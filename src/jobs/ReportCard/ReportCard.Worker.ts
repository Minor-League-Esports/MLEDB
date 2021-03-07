import {BaseWorker, Jobs} from "../helpers";
import {Job} from "bullmq";
import {lazyInject} from "../../services/inversify.config";
import {IReportCardsService} from "../../services/ReportCards/ReportCardsService";
import {TYPES} from "../../services/types";
import {IChannelMapService} from "../../services/ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {Client, TextChannel} from "discord.js";
import {inject} from "inversify";


class ReportCardWorker extends BaseWorker {
    @lazyInject(TYPES.ReportCardsService) reportCardsService:IReportCardsService;
    @lazyInject(TYPES.ChannelMapService) channelMapService:IChannelMapService;
    @inject(TYPES.DiscordClient) discordClient: Client;

    readonly handler = async (job: Job): Promise<void> => {
        if (!job.data.seriesId){
            throw new Error("Missing Series ID in Report Card Worker");
        }
        console.log("There is a Series ID in Report Card Worker");
        const seriesReportCard = await this.reportCardsService.getReportCard(job.data.seriesId);
        console.log(seriesReportCard);
        const channelId = await this.channelMapService.getChannelIdByType(ChannelType.REPORT_CARD_DEFAULT);
        console.log(channelId);
        const channel = this.discordClient.channels.cache.get(channelId) as TextChannel;
        console.log(channel);
        await channel.send(seriesReportCard);


    };

    jobType(): Jobs {
        return Jobs.REPORT_CARD;
    }
    
}


const _ReportCardWorker = new ReportCardWorker();
export {_ReportCardWorker as ReportCardWorker};