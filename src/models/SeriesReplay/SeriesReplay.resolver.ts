import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {SeriesReplay} from "./SeriesReplay.type";
import {SeriesReplayInput, SeriesReplayQuery} from "./SeriesReplay.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => SeriesReplay)
export class SeriesReplayResolver {

    // Return all instances of SeriesReplay
    @Query(() => [SeriesReplay])
    async allSeriesReplays() {
        return await (await getORM()).em.find(SeriesReplay, {}, {populate:true});
    }

    @Query(() => SeriesReplay)
    async seriesReplay(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(SeriesReplay, {id}, {populate:true});
    }

    @Query(()=> [SeriesReplay])
    async seriesReplays(@Arg("q") q: SeriesReplayQuery){
        return await (await getORM()).em.find(SeriesReplay, Object.assign(q), {populate: true})
    }

    @Mutation(() => SeriesReplay)
    async createSeriesReplay(@Arg("data") data: SeriesReplayInput) {
        const seriesReplay = new SeriesReplay(data);
        await (await getORM()).em.persistAndFlush([seriesReplay]);
        return seriesReplay;
    }
}