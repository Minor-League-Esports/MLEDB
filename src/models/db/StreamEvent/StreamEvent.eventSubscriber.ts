import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {StreamEvent} from "./StreamEvent.type";

@Subscriber()
export class StreamEventEventSubscriber implements EventSubscriber<StreamEvent> {

    getSubscribedEntities(): EntityName<StreamEvent>[] {
        return [StreamEvent];
    }

    async afterCreate(args: EventArgs<StreamEvent>): Promise<void> {
        // TODO call function to update fixture scheduling embed
    }

    async afterUpdate(args: EventArgs<StreamEvent>): Promise<void> {
        // TODO call function to update fixture scheduling embed if "channel" changes
    }

}