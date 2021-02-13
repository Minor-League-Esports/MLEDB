import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Player} from "./Player.type";
import {PlayerHistory} from "../PlayerHistory/PlayerHistory.type";
import {Role} from "../Enums/Role";
import {IRosterLockService} from "../../../services/RosterLock/RosterLockService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {GraphQLError} from "graphql";
import {ITransactionNotificationService} from "../../../services/TransactionNotification/TransactionNotificationService";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;
    @lazyInject(TYPES.TransactionNotificationService) transactionNotificationService: ITransactionNotificationService;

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
        const oldLeague = args.changeSet?.originalEntity?.league;
        const newLeague = args.changeSet?.entity.league;
        console.log(JSON.stringify(args.entity, null, 2));
        console.log(JSON.stringify(args.changeSet?.originalEntity, null, 2));
        console.log(oldTeam);
        console.log(newTeam);
        console.log(oldLeague);
        console.log(newLeague);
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
        const newTeam = args.changeSet?.entity?.team?.name;
        const oldLeague = args.changeSet?.originalEntity?.league;
        const newLeague = args.changeSet?.entity.league;
        if (oldTeam && newTeam && oldTeam !== newTeam) {
            console.log(`<@${playerDiscordId}> (${playerName})'s team has been changed from ${oldTeam} to ${newTeam}`);
            await this.transactionNotificationService.updateTransactionChannel(`<@${playerDiscordId}> (${playerName})'s team has been changed from ${oldTeam} to ${newTeam}`);
        }
        if (oldLeague && newLeague && oldLeague !== newLeague) {
            console.log(`<@${playerDiscordId}> (${playerName})'s league has been changed from ${oldLeague} to ${newLeague}`);
            await this.transactionNotificationService.updateTransactionChannel(`<@${playerDiscordId}> (${playerName})'s league has been changed from ${oldLeague} to ${newLeague}`);
        }

    }
}
