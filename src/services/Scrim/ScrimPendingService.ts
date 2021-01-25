import {MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimCreationService} from "./ScrimCreationService";

export interface IScrimPendingService { 
    getPendingEmbed(scrim: Scrim): Promise<MessageEmbed>;
}

@injectable()
export class ScrimPendingService { 
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ScrimCreationService) scrimCreationService: IScrimCreationService;

    async getPendingEmbed(scrim: Scrim): Promise<MessageEmbed> { 
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.author.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.author.league))
            .addField(...(await this.scrimCreationService.queueOptionCurrent(scrim)))
            .addField("Players", scrim.players.map(p => p.name).join("\n"));
        return embed;
    }
}