import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Player} from "./Player.type";
import {PlayerHistory} from "../PlayerHistory/PlayerHistory.type";
import {WaiverQueue} from "../../../jobs/Waivers/Waivers.Queue";
import {Role} from "../Enums/Role";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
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
            throw new Error("Reserve Roles have been deprecated and new reserves may not be signed.");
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
