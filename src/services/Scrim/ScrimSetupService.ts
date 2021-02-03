import {Message, MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {ScrimType, scrimTypeToString} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimInternalService} from "./ScrimInternalService";
import { ISeasonService } from "../Season/SeasonService";

export interface IScrimSetupService {
    getInitEmbed(): Promise<MessageEmbed>;

    setupInitEmbed(message: Message): Promise<void>;

    getSetupEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getConfirmationEmbed(scrim: Scrim): Promise<MessageEmbed>;

    setupConfirmationEmbed(message: Message): Promise<void>;

    getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed>;
}

@injectable()
export class ScrimSetupService implements IScrimSetupService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.ScrimInteralService) scrimService: IScrimInternalService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
        
    async getEmbedReactions(): Promise<Array<string>> {
        if (await this.seasonService.getCurrentSeason()) { 
            return ["✅", "🚫", "2️⃣", "3️⃣", "5️⃣", "7️⃣", "🤝", "💪", "🔠"];
        }

        // TODO: Remove the SOLOS option once testing is complete
        return ["✅", "🚫", "2️⃣", "3️⃣", "5️⃣", "7️⃣", "🤝", "🔠", "1️⃣"];
    }

    async getEmbedConfirmationReactions(): Promise<Array<string>> { 
        return ["☑️"];
    }

    async getEmbedTitle(): Promise<string> { 
        return "MLE Scrim Setup";
    }

    async getEmbedDescription(): Promise<string> {
        return `Set your queue preferences.
Press ✅ to complete. You will be asked for confirmation.
Press 🚫 to cancel.`;
    }

    async getEmbedFieldDoubles(): Promise<[string, string, boolean]> {
        return [
            "2️⃣ - Doubles",
            "Create a 2s scrim",
            true
        ];
    }

    async getEmbedFieldStandard(): Promise<[string, string, boolean]> {
        return [
            "3️⃣ - Standard",
            "Create a 3s scrim",
            true
        ];
    }

    async getEmbedFieldCasual(): Promise<[string, string]> {
        return [
            "🤝 - Casual",
            "Create a casual scrim.\nThis will not impact Elo or eligibility."
        ];
    }

    async getEmbedFieldCompetitive(): Promise<[string, string]> {
        return [
            "💪 - Competitive",
            "Create a competitive scrim, solo or with a team."
        ];
    }

    async getEmbedFieldRoundRobin(): Promise<[string, string]> {
        return [
            "🔠 - Round Robin",
            "Create a round robin scrim."
        ];
    }

    async getEmbedFieldBo5(): Promise<[string, string, boolean]> {
        return [
            "5️⃣ - Best of 5",
            "Create a Best of 5 Scrim",
            true];
    }

    async getEmbedFieldBo7(): Promise<[string, string, boolean]> {
        return [
            "7️⃣ - Best of 7",
            "Create a Best of 7 Scrim",
            true
        ];
    }

    async getEmbedFieldCurrentOptions(scrim: Scrim): Promise<[string, string]> {
        return [
            "Current Settings",
            `\`Format  :\` **${scrimTypeToString(scrim.scrimType)}**
            \`Mode    :\` **${modeToString(scrim.mode)}**
            \`Games   :\` **${await this.scrimService.getNumGames(scrim)}**`
        ];
    }

    async getEmbedFieldPleaseNote(): Promise<[string, string]> { 
        return [
            "Please Note",
            "Bots cannot remove DM reactions, so you must un-react before re-using a button."
        ];
    }

    async getEmbedFieldConfirmation(): Promise<[string, string]> { 
        return [
            "Are you sure?",
            "Press ☑️ to complete.\nPress 🚫 to cancel."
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

    async getSetupEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle(await this.getEmbedTitle())
            .setDescription(await this.getEmbedDescription())
            .addField("\u200b", "\u200b")
            .addField(...(await this.getEmbedFieldDoubles()))
            .addField(...(await this.getEmbedFieldStandard()))
            .addField("\u200b", "\u200b");
        
        if (await this.seasonService.getCurrentSeason()) {
            embed
                .addField(...(await this.getEmbedFieldCasual()))
                .addField(...(await this.getEmbedFieldCompetitive()))
                .addField(...(await this.getEmbedFieldRoundRobin()));
        }
        else { 
            embed
                .addField(...(await this.getEmbedFieldCasual()))
                .addField(...(await this.getEmbedFieldRoundRobin()));
        }
        
        if (scrim.scrimType === ScrimType.COMPETITIVE ||
            scrim.scrimType === ScrimType.CASUAL) { 
            embed
                .addField("\u200b", "\u200b")
                .addField(...(await this.getEmbedFieldBo5()))
                .addField(...(await this.getEmbedFieldBo7()));
        }
        
        embed
            .addField("\u200b", "\u200b")
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPleaseNote()));
        return embed;
    }

    async setupConfirmationEmbed(message: Message): Promise<void> {
        for (const reaction of await this.getEmbedConfirmationReactions()) {
            await message.react(reaction);
        }
        return;
    }

    async getConfirmationEmbed(scrim: Scrim): Promise<MessageEmbed> { 
        const embed = await this.getSetupEmbed(scrim);
        embed.addField(...(await this.getEmbedFieldConfirmation()));
        return embed;
    }

    async getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle("Setup complete.")
            .setDescription(`This scrim is now waiting for players to join.\nSee the post in ${await this.scrimChannelService.getScrimChannel()}.`)
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
        return embed;
    }
}