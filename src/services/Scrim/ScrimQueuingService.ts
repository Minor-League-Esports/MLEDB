import {Message, MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {scrimTypeToString} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimInternalService} from "./ScrimInternalService";

export interface IScrimQueuingService {
    getEmbedReactions(): Promise<Array<string>>;

    getEmbedTitle(): Promise<string>;

    getEmbedDescription(): Promise<string>;

    getEmbedFieldIsFull(): Promise<[string, string]>;

    getEmbedFieldCurrentOptions(scrim: Scrim): Promise<[string, string]>;

    getInitEmbed(): Promise<MessageEmbed>;

    setupInitEmbed(message: Message): Promise<void>;

    getQueuingEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed>;
}

@injectable()
export class ScrimQueuingService implements IScrimQueuingService { 
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ScrimInteralService) scrimService: IScrimInternalService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;

    async getEmbedReactions(): Promise<Array<string>> {
        return ["✅", "🚫"];
    }

    async getEmbedTitle(): Promise<string> {
        return "MLE Scrim Setup";
    }

    async getEmbedDescription(): Promise<string> {
        return `To join this scrim, press ✅.
            To leave this scrim, press 🚫.`;
    }

    async getEmbedFieldIsFull(): Promise<[string, string]> {
        return ["Scrim is full!", "This will disappear when the scrim is underway."];
    }

    async getEmbedFieldCurrentOptions(scrim: Scrim): Promise<[string, string]> {
        return [
            "Current Settings",
            `\`Format  :\` **${scrimTypeToString(scrim.scrimType)}**
            \`Mode    :\` **${modeToString(scrim.mode)}**
            \`Games   :\` **${await this.scrimService.getNumGames(scrim)}**
            \`Players :\` **${scrim.playerDiscordIds.length} / ${await this.scrimService.getNumSpots(scrim)}**`
        ];
    }

    async getInitEmbed(): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getMLEColors())
            .setThumbnail(await this.brandingService.getMLELogoLink())
            .setTitle("Initializing, please wait...");
        return embed;
    }

    async setupInitEmbed(message: Message): Promise<void> {
        for (const reaction of await this.getEmbedReactions()) {
            await message.react(reaction);
        }
        return;
    }

    async getQueuingEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setDescription(await this.getEmbedDescription())
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));

        if (await this.scrimService.isFull(scrim)) {
            embed.addField(...(await this.getEmbedFieldIsFull()));
        }

        return embed;
    }

    async getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setTitle("Setup complete.")
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
        return embed;
    }
}