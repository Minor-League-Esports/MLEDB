import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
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

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;
    @lazyInject(TYPES.TransactionNotificationService) transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;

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
                return ":money_with_wings:";
            }
        };

        const oldTeam = args.changeSet?.originalEntity?.team;
        const oldTeamEmoji: string = await getEmoji(oldTeam);

        if (args?.changeSet?.payload?.team) {
            // Team has changed
            const newTeam = args.changeSet.payload.team;
            const newTeamEmoji: string = await getEmoji(newTeam);

            let message = "";
            // `${oldLeagueEmoji}${oldTeamEmoji}${newTeamEmoji} <@${playerDiscordId}> has been signed to ${newTeam} from ${oldTeam}`
            switch (newTeam) {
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
                    message = `${oldLeagueEmoji}${oldTeamEmoji}${newTeamEmoji} <@${playerDiscordId}> has been signed to ${newTeam} from ${oldTeam}`;
                    break;
            }
            await this.transactionNotificationService.updateTransactionChannel(message);
        }


        if (args?.changeSet?.payload?.league) {
            // Team has changed
            const newLeague: League = args.changeSet?.entity.league;
            const newLeagueEmoji = await this.brandingService.toLeagueEmoji(newLeague);
            await this.transactionNotificationService.updateTransactionChannel(`${oldLeagueEmoji}${newLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has moved from ${oldLeagueEmoji} to ${newLeagueEmoji}`);
        }

    }
}
