import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {Series} from "./Series.type";
import {SeriesInput, SeriesQuery} from "./Series.inputs";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {ISeriesService} from "../../services/Series/SeriesService";


@Resolver(of => Series)
export class SeriesResolver {
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;


    @FieldResolver()
    scheduled_time(@Root() series: Series){
        if(series.stream_event && series.stream_event.event_time) return series.stream_event.event_time;
        return series.scheduled_time;
    }

    // Return all instances of Series
    @Query(() => [Series])
    async allSeries() {
        return this.seriesService.getAllSeries(true);
    }

    @Query(() => Series)
    async oneSeries(@Arg("id") id: number){
        return this.seriesService.getSeriesById(id, true);
    }

    @Query(()=> [Series])
    async series(@Arg("q") q: SeriesQuery){
        return this.seriesService.getSeries(q, true);
    }

    @Mutation(() => Series)
    async createSeries(@Arg("data") data: SeriesInput) {
        return this.seriesService.createSeries(data);
    }

    @Mutation(() => Series)
    async updateSeries(@Arg("data") data: SeriesInput, @Arg("id") id: number){
        return this.seriesService.updateSeries(data, id);
    }
}