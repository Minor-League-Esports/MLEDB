import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Player} from "./Player.type";
import {PlayerHistory} from "../PlayerHistory/PlayerHistory.type";
import {Role} from "../Enums/Role";
import {IRosterLockService} from "../../../services/RosterLock/RosterLockService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {GraphQLError} from "graphql";
import {TransactionNotificationService} from "../../../services/TransactionNotification/TransactionNotificationService";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;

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
        const deprecated_roles = [Role.ReserveA,Role.ReserveB,Role.ReserveC];
        if(deprecated_roles.includes(args.entity.role)){
            throw new GraphQLError("Reserve Roles have been deprecated and new reserves may not be signed.");
        }

        const oldLeague = args.changeSet?.originalEntity?.league;
        const newLeague = args.changeSet?.entity.league;

        const transactionNotifier = new TransactionNotificationService();
        if(oldTeam != newTeam ){
            transactionNotifier.updateTransactionChannel("Details of Team change");
        }
        if (oldLeague != newLeague){
            transactionNotifier.updateTransactionChannel("Details of league change");
        }

        const oldTeam = args.changeSet?.originalEntity?.team;
        const newTeam = args.changeSet?.entity?.team?.name;
        console.log(JSON.stringify(args.entity, null, 2));
        console.log(JSON.stringify(args.changeSet?.originalEntity, null, 2));
        console.log(oldTeam);
        console.log(newTeam);
        if(oldTeam && newTeam && oldTeam !== newTeam) {
            if (await this.rosterLockService.isRosterLocked() && !special_teams.includes(newTeam.toString())){
                throw new GraphQLError("Roster is currently locked so this operation cannot be performed");
            }
        }

    }

    async afterUpdate(args: EventArgs<Player>): Promise<void> {
        const history = PlayerHistory.create(args.entity);
        const em = args.em.fork(false, false);
        em.nativeInsert(history);

    }
}
