import { BaseWorker, Jobs } from "../helpers";
import { Job } from "bullmq";
import { lazyInject } from "../../services/inversify.config";
import { IReportCardsService } from "../../services/ReportCards/ReportCardsService";
import { TYPES } from "../../services/types";
import { IChannelMapService } from "../../services/ChannelMap/ChannelMapService";
import { ChannelType } from "../../models/db/Enums/ChannelType";
import { Client, TextChannel } from "discord.js";
import { ISeriesService } from "../../services/Series/SeriesService";
import { League } from "../../models/db/Enums/League";

class ReportCardWorker extends BaseWorker {
    @lazyInject(TYPES.ReportCardsService)
    reportCardsService: IReportCardsService;
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;

    readonly handler = async (job: Job): Promise<void> => {
        if (!job.data.seriesId) {
            throw new Error("Missing Series ID in Report Card Worker");
        }
        const seriesReportCard = await this.reportCardsService.getReportCard(job.data.seriesId);
        const series = await this.seriesService.getSeriesById(job.data.seriesId);
        let cType: ChannelType;
        if (series.fixture) {
            const league = series.league;
            switch (league) {
                case League.FOUNDATION:
                    cType = ChannelType.LEAGUE_REPORT_CARD_FOUNDATION;
                    break;
                case League.ACADEMY:
                    cType = ChannelType.LEAGUE_REPORT_CARD_ACADEMY;
                    break;
                case League.CHAMPION:
                    cType = ChannelType.LEAGUE_REPORT_CARD_CHAMPION;
                    break;
                case League.MASTER:
                    cType = ChannelType.LEAGUE_REPORT_CARD_MASTER;
                    break;
                case League.PREMIER:
                    cType = ChannelType.LEAGUE_REPORT_CARD_PREMIER;
                    break;
                case League.UNKNOWN:
                    cType = ChannelType.REPORT_CARD_DEFAULT;
                    break;
            }
        } else {
            cType = ChannelType.REPORT_CARD_DEFAULT;
        }

        const channelId = await this.channelMapService.getChannelIdByType(cType); //check what league the series is in, change channel type based on that.
        const channel = (await this.discordClient.channels.fetch(channelId)) as TextChannel;
        await channel.send(seriesReportCard);
    };

    jobType(): Jobs {
        return Jobs.REPORT_CARD;
    }
}

const _ReportCardWorker = new ReportCardWorker();
export { _ReportCardWorker as ReportCardWorker };
