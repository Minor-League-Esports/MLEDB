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



        const oldTeam = args.changeSet?.originalEntity?.team;
        const newTeam = args.changeSet?.entity?.team?.name;

        if (oldTeam && newTeam && oldTeam !== newTeam) {
            if (await this.rosterLockService.isRosterLocked() && !special_teams.includes(newTeam.toString())) {
                throw new GraphQLError("Roster is currently locked so this operation cannot be performed");
            }
        }

    }

    async afterUpdate(args: EventArgs<Player>): Promise<void> {
        const history = PlayerHistory.create(args.entity);
        const em = args.em.fork(false, false);
        em.nativeInsert(history);
        const playerName = args.changeSet?.originalEntity?.name;
        const playerDiscordId = args.changeSet?.originalEntity?.discordId;
        const oldTeam = args.changeSet?.originalEntity?.team;
        const oldTeamLogo = await this.brandingService.toTeamEmoji(oldTeam);
        const newTeam = args.changeSet?.entity?.team?.name;
        const oldLeague = args.changeSet?.originalEntity?.league;
        const oldLeagueLogo = await this.brandingService.toLeagueEmoji(oldLeague.toString());
        const newLeague = args.changeSet?.entity.league;


        if (oldTeam && newTeam && oldTeam !== newTeam) {
            //Branding here due to if statement confirming new is defined
            const newTeamLogo = await this.brandingService.toTeamEmoji(newTeam);
            console.log(`<@${playerDiscordId}> ${playerName}'s team has been changed from ${oldTeam} ${oldTeamLogo} to ${newTeam} ${newTeamLogo}`);
            await this.transactionNotificationService.updateTransactionChannel(`${oldLeagueLogo}${oldTeamLogo}${newTeamLogo} <@${playerDiscordId}> has been signed to ${newTeam} from ${oldTeam}`);
        }
        if (oldLeague && newLeague && oldLeague !== newLeague) {
            //Branding here due to if statement confirming that new is defined
            const newLeagueLogo = await this.brandingService.toLeagueEmoji(newLeague.toString());
            console.log(`<@${playerDiscordId}> (${playerName})'s league has been changed from ${oldLeague} ${oldLeagueLogo} to ${newLeague} ${newLeagueLogo}`);
            await this.transactionNotificationService.updateTransactionChannel(`${oldLeagueLogo}${newLeagueLogo}${oldTeamLogo} <@${playerDiscordId}> has been ranked out and will be moved to :money_with_wings:Free Agency:money_with_wings:`);
        }

    }
}
