import {EntityName, EventArgs, EventSubscriber, MikroORM, RequestContext, Subscriber} from "@mikro-orm/core";
import {Player} from "./Player.type";
import {PlayerHistory} from "../PlayerHistory/PlayerHistory.type";
import {Role} from "../Enums/Role";
import {IRosterLockService} from "../../../services/RosterLock/RosterLockService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {GraphQLError} from "graphql";
import {ITransactionNotificationService} from "../../../services/Transaction/TransactionNotificationService";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {League} from "../Enums/League";
import {ITeamService} from "../../../services/Team/TeamService";
import {Client} from "@typeit/discord";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";
import { IFranchiseStaffService } from "../../../services/FranchiseStaff/FranchiseStaffService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {ITransactionUpdateService} from "../../../services/Transaction/TransactionUpdateService";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;
    @lazyInject(TYPES.TransactionNotificationService) transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.TransactionUpdateService) transactionUpdateService: ITransactionUpdateService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.FranchiseStaffService) franchiseStaffService: IFranchiseStaffService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    getSubscribedEntities(): EntityName<Player>[] {
        return [Player];
    }

    async beforeUpdate(args: EventArgs<Player>): Promise<void> {
        await this.dls.log(JSON.stringify(args?.changeSet?.payload), `beforeUpdate ${args.entity.name}`);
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

        // Commented out because we check for roster lock prior to allowing transactions to be offered or accepted
        // LO needs to be able to move / sign / appoint players regardless of roster lock
        // e.g. retentions, draft, etc.

        // if (args?.changeSet?.payload.team) {
        //     const newTeam = args.changeSet?.entity?.team?.name;
        //     if (await this.rosterLockService.isRosterLocked() && !special_teams.includes(newTeam.toString())) {
        //         throw new GraphQLError("Roster is currently locked so this operation cannot be performed");
        //     }
        // }

    }

    async afterUpdate(args: EventArgs<Player>): Promise<void> {
        await this.dls.debug(JSON.stringify(args?.changeSet?.payload), `afterUpdate ${args.entity.name}`);
        const history = PlayerHistory.create(args.entity);
        const em = args.em.fork(false, false);
        em.nativeInsert(history);


        const playerDiscordId = args.changeSet?.originalEntity?.discordId;
        const oldTeamName = args.changeSet?.originalEntity?.team;

        console.log(args.changeSet?.payload);

        if (args?.changeSet?.payload?.team && args.changeSet?.originalEntity?.team && args.changeSet?.originalEntity?.team !== args?.changeSet?.payload?.team) {
            console.log("Yeet");
            // Team has changed
            const newTeamName = args.changeSet.payload.team;
            const newTeam = await this.teamService.getTeamByName(newTeamName, ["branding"]);

            // Unassign player from staff positions on their old team
            const oldTeam = await this.teamService.getTeamByName(oldTeamName);
            RequestContext.create(this.orm.em, async () => {
                await this.franchiseStaffService.removePlayerFromFranchiseStaff(args.entity, oldTeam);
            });

            await this.transactionUpdateService.updatePlayerName(args.entity, newTeam);
            await this.transactionUpdateService.updatePlayerRoles(args.entity, newTeam, oldTeam);

            const message = await this.transactionNotificationService.getTransactionVerbiage(args.entity, oldTeam, newTeam);
            await this.transactionNotificationService.sendTransactionNotification(message);
        }


        if (args?.changeSet?.payload?.league && args?.changeSet?.originalEntity?.league && args?.changeSet?.payload?.league !== args?.changeSet?.originalEntity?.league) {
            console.log("Skeet");
            const oldLeague: League = args.changeSet?.originalEntity?.league;

            const oldLeagueEmoji = await this.brandingService.toLeagueEmoji(oldLeague);
            const oldTeamEmoji: string = await this.brandingService.getEmoji(oldTeamName);
            // League has changed
            const newLeague: League = args.changeSet?.entity.league;
            const newLeagueEmoji = await this.brandingService.toLeagueEmoji(newLeague);
            await this.transactionNotificationService.sendTransactionNotification(`${oldLeagueEmoji}${newLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has moved from ${oldLeagueEmoji} to ${newLeagueEmoji}`);
        }
    }
}
