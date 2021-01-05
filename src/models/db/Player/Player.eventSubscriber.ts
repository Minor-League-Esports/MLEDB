import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Player} from "./Player.type";
import {PlayerHistory} from "../PlayerHistory/PlayerHistory.type";
import {WaiverQueue} from "../../../jobs/Waivers/Waivers.Queue";
import {Role} from "../Enums/Role";
import {IRosterLockService} from "../../../services/RosterLock/RosterLockService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;

    getSubscribedEntities(): EntityName<Player>[] {
        return [Player]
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
            throw new Error("Reserve Roles have been deprecated and new reserves may not be signed.")
        }
        //if(team is changing && rosterLock()RosterLock == true) Then throw a fit
        const oldName = args.changeSet?.originalEntity?.team?.name;
        const newName = args.changeSet?.entity?.team?.name;
        
        if(oldName !== newName && await this.rosterLockService.isRosterLocked()){
            throw new Error("You done messed up A A Ron")
        }

    }

    async afterUpdate(args: EventArgs<Player>): Promise<void> {
        const history = PlayerHistory.create(args.entity);
        if (history.team.name === "Waivers") {
            await WaiverQueue.add(history.mleid.toString(), history, {delay: 5000});
        }
        const em = args.em.fork(false, false);
        em.nativeInsert(history);
    }
}