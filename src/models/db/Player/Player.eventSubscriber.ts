import {EntityName, EventArgs, EventSubscriber, MikroORM, RequestContext, Subscriber} from "@mikro-orm/core";
import {Player} from "./Player.type";
import {PlayerHistory} from "../PlayerHistory/PlayerHistory.type";
import {Role} from "../Enums/Role";
import {IRosterLockService} from "../../../services/RosterLock/RosterLockService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {GraphQLError} from "graphql";
import {ITransactionNotificationService} from "../../../services/TransactionNotification/TransactionNotificationService";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {League} from "../Enums/League";
import { Unicode } from "../Enums/Unicode";
import {ITeamService} from "../../../services/Team/TeamService";
import {Client} from "@typeit/discord";
import {KnownServers} from "../../internal/KnownServers";
import {Guild} from "discord.js";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";
import { IFranchiseStaffService } from "../../../services/FranchiseStaff/FranchiseStaffService";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;
    @lazyInject(TYPES.TransactionNotificationService) transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.FranchiseStaffService) franchiseStaffService: IFranchiseStaffService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    getSubscribedEntities(): EntityName<Player>[] {
        return [Player];
    }

    async beforeUpdate(args: EventArgs<Player>): Promise<void> {
        const special_teams = [
            "FA",
            "RFA",
            "Waivers"
        ];
        if (special_teams.includes(args.entity.team.name)) {
            args.entity.role = Role.NONE;
        }
        const deprecated_roles = [Role.ReserveA, Role.ReserveB, Role.ReserveC];
        if (deprecated_roles.includes(args.entity.role)) {
            throw new GraphQLError("Reserve Roles have been deprecated and new reserves may not be signed.");
        }

        if (args?.changeSet?.payload.team) {
            const newTeam = args.changeSet?.entity?.team?.name;
            if (await this.rosterLockService.isRosterLocked() && !special_teams.includes(newTeam.toString())) {
                throw new GraphQLError("Roster is currently locked so this operation cannot be performed");
            }
        }

    }

    async afterUpdate(args: EventArgs<Player>): Promise<void> {
        const history = PlayerHistory.create(args.entity);
        const em = args.em.fork(false, false);
        em.nativeInsert(history);


        const playerDiscordId = args.changeSet?.originalEntity?.discordId;
        const oldLeague: League = args.changeSet?.originalEntity?.league;
        const oldLeagueEmoji = await this.brandingService.toLeagueEmoji(oldLeague);

        const getEmoji = async (newTeam: string): Promise<string> => {
            if (newTeam && !["RFA", "FA", "Waivers"].includes(newTeam)) {
                return (await this.brandingService.getTeamBranding(newTeam)).discordEmojiId;
            } else {
                return Unicode.MONEY_WITH_WINGS;
            }
        };

        const oldTeamName = args.changeSet?.originalEntity?.team;
        const oldTeamEmoji: string = await getEmoji(oldTeamName);

        if (args?.changeSet?.payload?.team) {
            // Team has changed
            const newTeamName = args.changeSet.payload.team;

            // Unassign player from staff positions on their old team
            RequestContext.create(this.orm.em, async () => {
                const oldTeam = await this.teamService.getTeamByName(oldTeamName);
                await this.franchiseStaffService.removePlayerFromFranchiseStaff(args.entity, oldTeam);
            });

            const newTeam = await this.teamService.getTeamByName(newTeamName);

            const allServers = this.client.guilds.cache.map(g => g.id);
            let server: Guild | undefined = undefined;
            // TODO: Make this a function
            if(allServers.includes(KnownServers.MLE_MAIN)) {
                server = await this.client.guilds.fetch(KnownServers.MLE_MAIN);
            } else if (allServers.includes(KnownServers.MLE_BETA)) {
                server = await this.client.guilds.fetch(KnownServers.MLE_BETA);
            } else if (allServers.includes(KnownServers.MLE_DEV)) {
                server = await this.client.guilds.fetch(KnownServers.MLE_DEV);
            }
            if(server) {
                const member = await server.members.fetch(args.entity.discordId);
                if(member) {
                    try {
                        await member.setNickname(`${newTeam.callsign} | ${args.entity.name}`, "Automated transaction update");
                    } catch (e) {
                        await this.dls.reportException(e, "Failed to update nickname");
                    }
                }
            }

            const newTeamEmoji: string = await getEmoji(newTeamName);

            let message = "";
            switch (newTeamName) {
                case "RFA":
                    message = `${oldLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has been placed on RFA.`;
                    break;
                case "FA":
                    message = `${oldLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has been released to FA.`;
                    break;
                case "Waivers":
                    message = `${oldLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has been placed on the Waiver Wire.`;
                    break;
                default:
                    message = `${oldLeagueEmoji}${oldTeamEmoji}${newTeamEmoji} <@${playerDiscordId}> has been signed to ${newTeamName} from ${oldTeamName}`;
                    break;
            }
            await this.transactionNotificationService.sendTransactionNotification(message);

        }


        if (args?.changeSet?.payload?.league) {
            // League has changed
            const newLeague: League = args.changeSet?.entity.league;
            const newLeagueEmoji = await this.brandingService.toLeagueEmoji(newLeague);
            await this.transactionNotificationService.sendTransactionNotification(`${oldLeagueEmoji}${newLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has moved from ${oldLeagueEmoji} to ${newLeagueEmoji}`);
        }

    }
}
