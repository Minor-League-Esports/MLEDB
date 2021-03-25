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
        await this.updateSchedulingEmbed(args);
    }

    async beforeDelete(args: EventArgs<StreamEvent>): Promise<void> {
        await this.updateSchedulingEmbed(args);
    }

    async updateSchedulingEmbed(args: EventArgs<StreamEvent>): Promise<void> {
        RequestContext.create(args.em, async () => {            
            await wrap(args.entity).init();
            
            if (!args.entity.series?.fixture) throw new Error(`Newly created StreamEvent with id=${args.entity.id} has no associated series (${args.entity.series}) or fixture (${args.entity.series?.fixture})`);
            const fixture = await this.fixtureService.getFixtureById(args.entity.series?.fixture.id, true);
            
            await this.schedulingChannelService.updatePinnedEmbed(fixture);    
        });
    }
}