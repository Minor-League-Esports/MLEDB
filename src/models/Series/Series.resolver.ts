import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {Series} from "./Series.type";
import {SeriesInput, SeriesQuery} from "./Series.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => Series)
export class SeriesResolver {

    @FieldResolver()
    scheduled_time(@Root() series: Series){
        if(series.stream_event && series.stream_event.event_time) return series.stream_event.event_time;
        return series.scheduled_time;
    }

    // Return all instances of Series
    @Query(() => [Series])
    async allSeries() {
        return await (await getORM()).em.find(Series, {}, {populate:true});
    }

    @Query(() => Series)
    async oneSeries(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(Series, {id}, {populate:true});
    }

    @Query(()=> [Series])
    async series(@Arg("q") q: SeriesQuery){
        return await (await getORM()).em.find(Series, Object.assign(q), {populate: true})
    }

    @Mutation(() => Series)
    async createSeries(@Arg("data") data: SeriesInput) {
        const series = new Series(data);
        await (await getORM()).em.persistAndFlush([series]);
        return series;
    }

    @Mutation(() => Series)
    async updateSeries(@Arg("data") data: SeriesInput, @Arg("id") id: number){
        let series = await (await getORM()).em.findOneOrFail(Series, {id});
        series = Object.assign(series, data);
        await (await getORM()).em.persistAndFlush([series]);
        return series;
    }
}