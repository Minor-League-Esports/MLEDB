import {Message, MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {BrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";

export interface IScrimCreationService {
    reactions(): Promise<Array<string>>;

    initTitle(): Promise<string>;

    queueDescription(): Promise<string>;

    queueOptionBo5(): Promise<[string, string, boolean]>;

    queueOptionBo7(): Promise<[string, string, boolean]>;

    queueOption4mans(): Promise<Array<string>>;

    queueOptionCurrent(scrim: Scrim): Promise<[string, string]>;

    getInitEmbed(): Promise<MessageEmbed>;

    setupInitEmbed(message: Message): Promise<void>;

    getSetupEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getConfirmationEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed>;
}

@injectable()
export class ScrimCreationService implements IScrimCreationService {
    @inject(TYPES.BrandingService) brandingService: BrandingService;
        
    async reactions(): Promise<Array<string>> {
        // TODO: Remove the SOLOS option once testing is complete
        return ["✅", "🚫", "2️⃣", "3️⃣", "5️⃣", "7️⃣", "🤝", "💪", "🔠", "1️⃣"];
    }

    async initTitle(): Promise<string> {
        return "MLE Scrim Queue";
    }

    async queueDescription(): Promise<string> {
        return `Set your queue preferences.
When you are finished, press ✅ to enter the queue.
Press 🚫 at any time to cancel.`;
    }

    async queueOptionDoubles(): Promise<[string, string, boolean]> {
        return ["2️⃣ - Doubles", "Create a 2s scrim", true];
    }

    async queueOptionStandard(): Promise<[string, string, boolean]> {
        return ["3️⃣ - Standard", "Create a 3s scrim", true];
    }

    async queueOptionBo5(): Promise<[string, string, boolean]> {
        return ["5️⃣ - Best of 5", "Create a Best of 5 Scrim", true];
    }

    async queueOptionBo7(): Promise<[string, string, boolean]> {
        return ["7️⃣ - Best of 7", "Create a Best of 7 Scrim", true];
    }

    async queueOptionCasual(): Promise<[string, string]> {
        return ["🤝 - Casual", "Create a casual scrim.\nThis will not impact Elo or eligibility."];
    }

    async queueOptionCompetitive(): Promise<[string, string]> {
        return ["💪 - Best Of", "Create a best of scrim."];
    }

    async queueOption4mans(): Promise<[string, string]> {
        return ["🔠 - 4mans", "Create a 4mans-style scrim."];
    }

    async queueOptionCurrent(scrim: Scrim): Promise<[string, string]> {
        return ["Current Settings", `Format: ${scrim.scrimType}\nGames: ${scrim.numGames}\nMode: ${modeToString(scrim.mode)}`];
    }

    async queueOptionConfrim(): Promise<[string, string]> { 
        return ["Are you sure?", "Please review your settings and check ✅ to confirm, or 🚫 to cancel."];
    }

    async getInitEmbed(): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getMLEColors())
            .setThumbnail(await this.brandingService.getMLELogoLink())
            .setTitle(await this.initTitle())
            .setDescription("Initializing, please wait...");
        return embed;
    }

    async setupInitEmbed(message: Message): Promise<void> {
        for (const reaction of await this.reactions()) {
            await message.react(reaction);
        }
        return;
    }

    async getSetupEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.author.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.author.league))
            .setTitle(await this.initTitle())
            .setDescription(await this.queueDescription())
            .addField(...(await this.queueOptionDoubles()))
            .addField(...(await this.queueOptionStandard()))
            .addField("\u200b", "\u200b")
            .addField(...(await this.queueOptionBo5()))
            .addField(...(await this.queueOptionBo7()))
            .addField("\u200b", "\u200b")
            .addField(...(await this.queueOptionCasual()))
            .addField(...(await this.queueOptionCompetitive()))
            .addField(...(await this.queueOption4mans()))
            .addField(...(await this.queueOptionCurrent(scrim)));
        return embed;
    }

    async getConfirmationEmbed(scrim: Scrim): Promise<MessageEmbed> { 
        const embed = await this.getSetupEmbed(scrim);
        embed.addField(...(await this.queueOptionConfrim()));
        return embed;
    }

    async getCompleteEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.author.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.author.league))
            .setTitle("Setup complete.")
            .addField(...(await this.queueOptionCurrent(scrim)));
        return embed;
    }
}