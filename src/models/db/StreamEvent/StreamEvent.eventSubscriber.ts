import {EntityName, EventArgs, EventSubscriber, MikroORM, RequestContext, Subscriber, wrap} from "@mikro-orm/core";
import { emit } from "superagent";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { lazyInject } from "../../../services/inversify.config";
import { ISchedulingChannelService } from "../../../services/SchedulingChannelService/SchedulingChannelService";
import { TYPES } from "../../../services/types";
import {StreamEvent} from "./StreamEvent.type";

@Subscriber()
export class StreamEventEventSubscriber implements EventSubscriber<StreamEvent> {
    @lazyInject(TYPES.SchedulingChannelService) schedulingChannelService: ISchedulingChannelService;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;

    getSubscribedEntities(): EntityName<StreamEvent>[] {
        return [StreamEvent];
    }

    async afterCreate(args: EventArgs<StreamEvent>): Promise<void> {
        RequestContext.create(args.em, async () => {
            this.updateSchedulingEmbed(args.entity);
        });
    }

    async beforeDelete(args: EventArgs<StreamEvent>): Promise<void> {
        RequestContext.create(args.em, async () => {
            this.updateSchedulingEmbed(args.entity);
        });
    }

    async updateSchedulingEmbed(streamEvent: StreamEvent): Promise<void> {
        await wrap(streamEvent).init();

        if (!streamEvent.series?.fixture) throw new Error(`Newly created StreamEvent with id=${streamEvent.id} has no associated series (${streamEvent.series}) or fixture (${streamEvent.series?.fixture})`);
        const fixture = await this.fixtureService.getFixtureById(streamEvent.series?.fixture.id, true);

        await this.schedulingChannelService.updatePinnedEmbed(fixture);    
    }
}