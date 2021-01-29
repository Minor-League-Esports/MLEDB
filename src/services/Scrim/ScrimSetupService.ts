import {Message, MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {ScrimType} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";

export interface IScrimSetupService {
    getEmbedReactions(): Promise<Array<string>>;

    getEmbedTitle(): Promise<string>;

    getEmbedDescription(): Promise<string>;

    getEmbedFieldDoubles(): Promise<[string, string, boolean]>;

    getEmbedFieldStandard(): Promise<[string, string, boolean]>;

    getEmbedFieldCasual(): Promise<Array<string>>;

    getEmbedFieldCompetitive(): Promise<Array<string>>;

    getEmbedFieldRoundRobin(): Promise<Array<string>>;

    getEmbedFieldBo5(): Promise<[string, string, boolean]>;

    getEmbedFieldBo7(): Promise<[string, string, boolean]>;

    getEmbedFieldCurrentOptions(scrim: Scrim): Promise<[string, string]>;

    getInitEmbed(): Promise<MessageEmbed>;

    setupInitEmbed(message: Message): Promise<void>;

    getSetupEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getConfirmationEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed>;
}

@injectable()
export class ScrimSetupService implements IScrimSetupService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
        
    async getEmbedReactions(): Promise<Array<string>> {
        // TODO: Remove the SOLOS option once testing is complete
        return ["✅", "🚫", "2️⃣", "3️⃣", "5️⃣", "7️⃣", "🤝", "💪", "🔠", "1️⃣"];
    }

    async getEmbedTitle(): Promise<string> { 
        return "MLE Scrim Setup";
    }

    async getEmbedDescription(): Promise<string> {
        return `Set your queue preferences.
Press ✅ to complete. You will be asked for confirmation.
Press 🚫 to cancel.

**Please Note:** Bots cannot remove DM reactions, so you have to un-react before reacting again to use a button.`;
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
            `Format: ${scrim.scrimType}
            Games: ${scrim.getNumGames()}
            Mode: ${modeToString(scrim.mode)}`
        ];
    }

    async getEmbedFieldConfirmation(): Promise<[string, string]> { 
        return [
            "Are you sure?",
            "Press ✅ to complete.\nPress 🚫 to cancel."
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
            .setColor(await this.brandingService.getColorByLeague(scrim.author.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.author.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle(await this.getEmbedTitle())
            .setDescription(await this.getEmbedDescription())
            .addField(...(await this.getEmbedFieldDoubles()))
            .addField(...(await this.getEmbedFieldStandard()))
            .addField("\u200b", "\u200b")
            .addField(...(await this.getEmbedFieldCasual()))
            .addField(...(await this.getEmbedFieldCompetitive()))
            .addField(...(await this.getEmbedFieldRoundRobin()));
        
        if (scrim.scrimType === ScrimType.COMPETITIVE ||
            scrim.scrimType === ScrimType.CASUAL) { 
            embed
                .addField("\u200b", "\u200b")
                .addField(...(await this.getEmbedFieldBo5()))
                .addField(...(await this.getEmbedFieldBo7()));
        }
        
        embed
            .addField("\u200b", "\u200b")
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
        return embed;
    }

    async getConfirmationEmbed(scrim: Scrim): Promise<MessageEmbed> { 
        const embed = await this.getSetupEmbed(scrim);
        embed.addField(...(await this.getEmbedFieldConfirmation()));
        return embed;
    }

    async getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.author.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.author.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle("Setup complete.")
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
        return embed;
    }
}