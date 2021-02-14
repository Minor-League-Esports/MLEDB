import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {MessageEmbed} from "discord.js";
import {League} from "../../models/db/Enums/League";
import {IBrandingService} from "../Branding/BrandingService";

export interface IDiscordReportCardService {

    getReportCard(replays:SeriesReplay[]): Promise<MessageEmbed>;

}

@injectable()
export class DiscordReportCardService implements IDiscordReportCardService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    async getReportCard(replays: SeriesReplay[]): Promise<MessageEmbed> {
        console.log(replays.length); //TODO:remove
        const reportCard = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN));
        return reportCard;
    }

}