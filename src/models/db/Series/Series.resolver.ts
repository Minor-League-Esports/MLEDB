import { Arg, FieldResolver, Mutation, Query, Resolver, Root } from "type-graphql";
import { Series } from "./Series.type";
import { SeriesInput, SeriesQuery } from "./Series.inputs";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ISeriesService } from "../../../services/Series/SeriesService";
import { ReportCardQueue } from "../../../jobs/ReportCard/ReportCard.Queue";

@Resolver(() => Series)
export class SeriesResolver {
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;

    @FieldResolver()
    scheduled_time(@Root() series: Series): Date | undefined {
        return this.seriesService.getScheduledTime(series);
    }

    // Return all instances of Series
    @Query(() => [Series])
    async allSeries(): Promise<Array<Series>> {
        return this.seriesService.getAllSeries(true);
    }

    @Query(() => Series)
    async oneSeries(@Arg("id") id: number): Promise<Series> {
        return this.seriesService.getSeriesById(id, true);
    }

    @Query(() => [Series])
    async series(@Arg("q") q: SeriesQuery): Promise<Array<Series>> {
        return this.seriesService.getSeries(q, true);
    }

    @Mutation(() => Series)
    async createSeries(@Arg("data") data: SeriesInput): Promise<Series> {
        return this.seriesService.createSeries(data);
    }

    @Mutation(() => Series)
    async updateSeries(@Arg("data") data: SeriesInput, @Arg("id") id: number): Promise<Series> {
        return this.seriesService.updateSeries(data, id);
    }

    @Mutation(() => Boolean)
    async postReportCard(@Arg("seriesId") seriesId: number): Promise<boolean> {
        await ReportCardQueue.queue.add(seriesId.toString(), { seriesId });
        return true;
    }
}
