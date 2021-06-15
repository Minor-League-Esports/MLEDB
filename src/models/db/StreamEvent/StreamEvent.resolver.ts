import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { StreamEvent } from "./StreamEvent.type";
import { StreamEventInput, StreamEventQuery } from "./StreamEvent.inputs";
import { lazyInject } from "../../../services/inversify.config";
import { IStreamEventService } from "../../../services/StreamEvent/StreamEventService";
import { TYPES } from "../../../services/types";

@Resolver(() => StreamEvent)
export class StreamEventResolver {
    @lazyInject(TYPES.StreamEventService)
    streamEventService: IStreamEventService;

    // Return all instances of StreamEvent
    @Query(() => [StreamEvent])
    async allStreamEvents(): Promise<Array<StreamEvent>> {
        return this.streamEventService.getAllStreamEvent(true);
    }

    @Query(() => StreamEvent)
    async streamEvent(@Arg("id") id: number): Promise<StreamEvent> {
        return this.streamEventService.getStreamEventById(id, true);
    }

    @Query(() => [StreamEvent])
    async streamEvents(@Arg("q") q: StreamEventQuery): Promise<Array<StreamEvent>> {
        return this.streamEventService.getStreamEvent(q, true);
    }

    @Mutation(() => StreamEvent)
    async createStreamEvent(@Arg("data") data: StreamEventInput): Promise<StreamEvent> {
        return this.streamEventService.createStreamEvent(data);
    }

    @Mutation(() => StreamEvent)
    async updateStreamEvent(@Arg("data") data: StreamEventInput, @Arg("id") id: number): Promise<StreamEvent> {
        return this.streamEventService.updateStreamEvent(data, id);
    }
}
