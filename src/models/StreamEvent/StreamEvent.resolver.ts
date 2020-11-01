import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {StreamEvent} from "./StreamEvent.type";
import {StreamEventInput, StreamEventQuery} from "./StreamEvent.inputs";
import {getORM} from "../../ORMFactory";

@Resolver(of => StreamEvent)
export class StreamEventResolver {

    // Return all instances of StreamEvent
    @Query(() => [StreamEvent])
    async allStreamEvents() {
        return await (await getORM()).em.find(StreamEvent, {}, {populate: true});
    }

    @Query(() => StreamEvent)
    async streamEvent(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(StreamEvent, {id}, {populate:true});
    }

    @Query(()=> [StreamEvent])
    async streamEvents(@Arg("q") q: StreamEventQuery){
        return await (await getORM()).em.find(StreamEvent, Object.assign(q), {populate: true})
    }

    @Mutation(() => StreamEvent)
    async createStreamEvent(@Arg("data") data: StreamEventInput) {
        const streamEvent = new StreamEvent(data);
        await (await getORM()).em.persistAndFlush([streamEvent]);
        return streamEvent;
    }

    @Mutation(() => StreamEvent)
    async updateStreamEvent(@Arg("data") data: StreamEventInput, @Arg("id") id: number){
        let streamEvent = await (await getORM()).em.findOneOrFail(StreamEvent, {id});
        streamEvent = Object.assign(streamEvent, data);
        await (await getORM()).em.persistAndFlush([streamEvent]);
        return streamEvent;
    }
}