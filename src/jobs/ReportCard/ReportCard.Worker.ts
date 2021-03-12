import {BaseWorker, Jobs} from "../helpers";
import {Job} from "bullmq";
import {lazyInject} from "../../services/inversify.config";
import {IReportCardsService} from "../../services/ReportCards/ReportCardsService";
import {TYPES} from "../../services/types";
import {IChannelMapService} from "../../services/ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {Client, TextChannel} from "discord.js";


class ReportCardWorker extends BaseWorker {
    @lazyInject(TYPES.ReportCardsService) reportCardsService:IReportCardsService;
    @lazyInject(TYPES.ChannelMapService) channelMapService:IChannelMapService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    readonly handler = async (job: Job): Promise<void> => {
        if (!job.data.seriesId){
            throw new Error("Missing Series ID in Report Card Worker");
        }
        const seriesReportCard = await this.reportCardsService.getReportCard(job.data.seriesId);
        const channelId = await this.channelMapService.getChannelIdByType(ChannelType.REPORT_CARD_DEFAULT);
        const channel = this.discordClient.channels.cache.get(channelId) as TextChannel;
        await channel.send(seriesReportCard);


    };

    jobType(): Jobs {
        return Jobs.REPORT_CARD;
    }
    
}


const _ReportCardWorker = new ReportCardWorker();
export {_ReportCardWorker as ReportCardWorker};