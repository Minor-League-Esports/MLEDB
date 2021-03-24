import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Match} from "./Match.type";

@Subscriber()
export class MatchEventSubscriber implements EventSubscriber<Match> {

    getSubscribedEntities(): EntityName<Match>[] {
        return [Match];
    }

    async afterUpdate(args: EventArgs<Match>): Promise<void> {
        // TODO call function to update fixture scheduling embed if "from" or "to" changes
    }

}