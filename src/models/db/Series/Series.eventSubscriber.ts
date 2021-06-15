import { EntityName, EventArgs, EventSubscriber, RequestContext, Subscriber, wrap } from "@mikro-orm/core";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { lazyInject } from "../../../services/inversify.config";
import { ISchedulingChannelService } from "../../../services/SchedulingChannelService/SchedulingChannelService";
import { TYPES } from "../../../services/types";
import { Series } from "./Series.type";

@Subscriber()
export class SeriesEventSubscriber implements EventSubscriber<Series> {
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.SchedulingChannelService)
    schedulingChannelService: ISchedulingChannelService;

    getSubscribedEntities(): EntityName<Series>[] {
        return [Series];
    }

    async beforeUpdate(args: EventArgs<Series>): Promise<void> {
        if ((!args.entity.fixture && !args.entity.scrim) || (args.entity.fixture && args.entity.scrim)) {
            throw new Error("Constraint failed, either scrim or fixture must be defined, not neither or both.");
        }
    }

    async afterUpdate(args: EventArgs<Series>): Promise<void> {
        if (args.entity.fixture) {
            this.updateSchedulingEmbed(args);
        }
    }

    async updateSchedulingEmbed(args: EventArgs<Series>): Promise<void> {
        return new Promise(resolve => {
            RequestContext.create(args.em, async () => {
                await wrap(args.entity).init();

                if (!args.entity.fixture)
                    throw new Error(
                        `Newly created StreamEvent with id=${args.entity.id} has no associated fixture (${args.entity.fixture})`
                    );
                const fixture = await this.fixtureService.getFixtureById(args.entity.fixture.id, true);

                await this.schedulingChannelService.updatePinnedEmbed(fixture);
                resolve();
            });
        });
    }
}
