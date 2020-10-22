import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Player, PlayerCore} from "./Player.type";
import {PlayerHistory} from "../PlayerHistory/PlayerHistory.type";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player>{
    getSubscribedEntities(): EntityName<Player>[] {
        console.log("Foo");
        return [Player]
    }

    async afterUpdate(args: EventArgs<Player>): Promise<void>{
        const history = PlayerHistory.create(args.entity);
        const em = args.em.fork(false, false);
        em.nativeInsert(history);

        console.log("Yesssss");
        console.log(em);
        console.log(history);
    }
}