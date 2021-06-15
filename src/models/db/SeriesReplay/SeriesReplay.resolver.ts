import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { SeriesReplay } from "./SeriesReplay.type";
import { SeriesReplayInput, SeriesReplayQuery } from "./SeriesReplay.inputs";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ISeriesReplayService } from "../../../services/SeriesReplay/SeriesReplayService";

@Resolver(() => SeriesReplay)
export class SeriesReplayResolver {
    @lazyInject(TYPES.SeriesReplayService) seriesService: ISeriesReplayService;

    // Return all instances of SeriesReplay
    @Query(() => [SeriesReplay])
    async allSeriesReplays(): Promise<Array<SeriesReplay>> {
        return this.seriesService.getAllSeriesReplays(true);
    }

    @Query(() => SeriesReplay)
    async seriesReplay(@Arg("id") id: number): Promise<SeriesReplay> {
        return this.seriesService.getSeriesReplayById(id, true);
    }

    @Query(() => [SeriesReplay])
    async seriesReplays(@Arg("q") q: SeriesReplayQuery): Promise<Array<SeriesReplay>> {
        return this.seriesService.getSeriesReplays(q, true);
    }

    @Mutation(() => SeriesReplay)
    async createSeriesReplay(@Arg("data") data: SeriesReplayInput): Promise<SeriesReplay> {
        return this.seriesService.createSeriesReplay(data);
    }
}
