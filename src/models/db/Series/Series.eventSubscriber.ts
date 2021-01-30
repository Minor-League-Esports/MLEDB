import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Series} from "./Series.type";

@Subscriber()
export class SeriesEventSubscriber implements EventSubscriber<Series> {

    getSubscribedEntities(): EntityName<Series>[] {
        return [Series];
    }

    async beforeUpdate(args: EventArgs<Series>): Promise<void> {
        if ((!args.entity.fixture && !args.entity.scrim) || (args.entity.fixture && args.entity.scrim)) {
            throw new Error("Constraint failed, either scrim or fixture must be defined, not neither or both.");
        }
    }
}