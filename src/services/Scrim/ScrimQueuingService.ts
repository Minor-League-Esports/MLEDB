import {Message, MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimType, scrimTypeToString} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IPlayerService} from "../Player/PlayerService";
import { Unicode } from "../../models/db/Enums/Unicode";

export interface IScrimQueuingService {
    setupQueuingEmbed(scrim: ScrimInternal, message: Message): Promise<void>;

    setupConfirmPingsEmbed(message: Message): Promise<void>;

    getQueuingEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getConfirmPingsEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getGenericEmbed(scrim: ScrimInternal, reason: string, settings?: boolean): Promise<MessageEmbed>;
}

@injectable()
export class ScrimQueuingService implements IScrimQueuingService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;

    private async getQueuingEmbedReactions(scrim: ScrimInternal): Promise<Array<string>> {
        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
        }
        else { 
            return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CHECKMARK_BLUE}`, `${Unicode.CANCEL}`];
        }
    }

    private async getConfirmPingsEmbedReactions(): Promise<Array<string>> {
        return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
    }

    private async getEmbedDescription(scrim: ScrimInternal): Promise<string> {
        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            return `To join this scrim, press ${Unicode.CHECKMARK_GREEN}.
            To leave this scrim, press ${Unicode.CANCEL}.`;
        }
        else { 
            return `To join this scrim, press ${Unicode.CHECKMARK_GREEN}.
            To join this scrim with teammates, press ${Unicode.CHECKMARK_BLUE}.
            To leave this scrim, press ${Unicode.CANCEL}.`;
        }
    }

    private async getEmbedConfirmPingsDescription(scrim: ScrimInternal): Promise<string> {
        return `You have been added to a scrim by <@${(await this.scrimInternalService.getCollectPingsFrom(scrim))?.discordId}>.
Press ${Unicode.CHECKMARK_GREEN} to confirm.
Press ${Unicode.CANCEL} to cancel.`;
    }

    private async getEmbedFieldIsFull(): Promise<[string, string]> {
        return ["Scrim is full!", "This will disappear when the scrim is underway."];
    }

    private async getEmbedFieldCurrentOptions(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        return [
            "Settings",
            `\`Format  :\` **${scrimTypeToString(scrim.scrimType)}**
             \`Mode    :\` **${modeToString(scrim.mode)}**
             \`Games   :\` **${await this.scrimInternalService.getNumGames(scrim)}**
             \`Players :\` **${scrim.playerDiscordIds.length} / ${await this.scrimInternalService.getNumSpots(scrim)}**`,
            true
        ];
    }

    private async getEmbedFieldHost(scrim: ScrimInternal): Promise<[string, string, boolean]> { 
        const player = await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId, true);
        return [
            "Host",
            `\`Name    :\` ${player.name}
             \`Team    :\` ${player.team.name}`,
            true
        ];
    }

    async setupQueuingEmbed(scrim: ScrimInternal, message: Message): Promise<void> {
        for (const reaction of await this.getQueuingEmbedReactions(scrim)) {
            await message.react(reaction);
        }
        return;
    }

    async setupConfirmPingsEmbed(message: Message): Promise<void> {
        for (const reaction of await this.getConfirmPingsEmbedReactions()) {
            await message.react(reaction);
        }
        return;
    }

    async getQueuingEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setDescription(await this.getEmbedDescription(scrim))
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));

        if (scrim.isHosted) {
            embed.addField(...(await this.getEmbedFieldHost(scrim)));
        }

        if (await this.scrimInternalService.isFull(scrim)) {
            embed.addField(...(await this.getEmbedFieldIsFull()));
        }

        return embed;
    }

    async getConfirmPingsEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setDescription(await this.getEmbedConfirmPingsDescription(scrim))
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));

        return embed;
    }

    async getGenericEmbed(scrim: ScrimInternal, reason: string, settings = true): Promise<MessageEmbed> { 
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle(`${reason}`);
        
        if (settings) {  
            embed.addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
        }

        return embed;
    }
}