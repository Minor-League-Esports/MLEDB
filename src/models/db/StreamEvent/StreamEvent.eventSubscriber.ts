import {EntityName, EventArgs, EventSubscriber, RequestContext, Subscriber} from "@mikro-orm/core";
import { emit } from "superagent";
import { lazyInject } from "../../../services/inversify.config";
import { ISchedulingChannelService } from "../../../services/SchedulingChannelService/SchedulingChannelService";
import { TYPES } from "../../../services/types";
import {StreamEvent} from "./StreamEvent.type";

@Subscriber()
export class StreamEventEventSubscriber implements EventSubscriber<StreamEvent> {
    @lazyInject(TYPES.SchedulingChannelService) schedulingChannelService: ISchedulingChannelService;

    getSubscribedEntities(): EntityName<StreamEvent>[] {
        return [StreamEvent];
    }

    async afterCreate(args: EventArgs<StreamEvent>): Promise<void> {
        RequestContext.create(args.em, async () => {
            const streamEvent = await args.em.findOneOrFail(StreamEvent, {id: args.entity.id}, ["series", "series.fixture"]);
            if (!streamEvent.series?.fixture) throw new Error(`New StreamEvent with id=${streamEvent.id} has no associated series (${streamEvent.series}) or fixture (${streamEvent.series?.fixture}) in StreamEvent afterUpdate eventSubscriber`);

            await this.schedulingChannelService.updatePinnedEmbed(streamEvent.series.fixture);    
        });
    }

    async afterUpdate(args: EventArgs<StreamEvent>): Promise<void> {
        // TODO call function to update fixture scheduling embed if "channel" changes
    }

}