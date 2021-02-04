import {Message, MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimType, scrimTypeToString} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimInternalService} from "./ScrimInternalService";
import {ISeasonService} from "../Season/SeasonService";

export interface IScrimSetupService {
    getSetupEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getSetupEmbedCompact(scrim: ScrimInternal): Promise<MessageEmbed>;

    prepareSetupEmbed(scrim: ScrimInternal, message: Message): Promise<void>;

    getConfirmationEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    prepareConfirmationEmbed(message: Message): Promise<void>;

    getCompleteEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;
}

@injectable()
export class ScrimSetupService implements IScrimSetupService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.ScrimInteralService) scrimService: IScrimInternalService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
        
    async getEmbedReactions(scrim: ScrimInternal): Promise<Array<string>> {
        const reactions = ["✅", "🚫", "2️⃣", "3️⃣", "5️⃣", "7️⃣", "🔠", "🤝"];
        if (await this.seasonService.getCurrentSeason()) {reactions.push("💪");}
        if (scrim.authorCanHost) {reactions.push("💳");}

        return reactions;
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

    async getEmbedFieldMode(): Promise<[string, string, boolean]> { 
        const title = "Game Mode";
        const text = ["2️⃣ - Doubles", "3️⃣ - Standard"];
        return [title, text.join("\n"), true];
    }

    async getEmbedFieldNumGames(): Promise<[string, string, boolean]> {
        const title = "Game Count";
        const text = ["5️⃣ - Best of 5", "7️⃣ - Best of 7"];
        return [title, text.join("\n"), true];
    }

    async getEmbedFieldScrimType(): Promise<[string, string]> {
        const title = "Scrim Type";
        const text = [
            "🔠 `Round Robin` - Play with different combos.",
            "🤝 `Casual     ` - Play without league requirements or Elo.",
            "💪 `Competitive` - Play competitively, solo or with a team."
        ];
        // Done this way to make ^that line up correctly here
        if (!(await this.seasonService.getCurrentSeason())) {text.pop();}

        return [title, text.join("\n")];
    }

    async getEmbedFieldDoubles(): Promise<[string, string, boolean]> {
        return [
            "2️⃣ - Doubles",
            "Play 2s",
            true
        ];
    }

    async getEmbedFieldStandard(): Promise<[string, string, boolean]> {
        return [
            "3️⃣ - Standard",
            "Play 3s",
            true
        ];
    }

    async getEmbedFieldBo5(): Promise<[string, string, boolean]> {
        return [
            "5️⃣ - Best of 5",
            "Create a Best of 5 Scrim",
            true
        ];
    }

    async getEmbedFieldBo7(): Promise<[string, string, boolean]> {
        return [
            "7️⃣ - Best of 7",
            "Create a Best of 7 Scrim",
            true
        ];
    }

    async getEmbedFieldCasual(): Promise<[string, string, boolean]> {
        return [
            "🤝 - Casual",
            "This will not impact Elo or eligibility, and have no league requirements.",
            true
        ];
    }

    async getEmbedFieldCompetitive(): Promise<[string, string, boolean]> {
        return [
            "💪 - Competitive",
            "Play a competitive best-of series, solo or with a team.",
            true
        ];
    }

    async getEmbedFieldRoundRobin(): Promise<[string, string, boolean]> {
        return [
            "🔠 - Round Robin",
            "Play games with different combinations of players.",
            true
        ];
    }

    async getEmbedFieldCanHost(): Promise<[string, string]> { 
        return [
            "💳 - Host A Scrim",
            "Host this scrim without playing in it. Useful for try outs."
        ];
    }

    async getEmbedFieldCurrentOptions(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        const title = "Current Settings";
        const text =
            `\`Format  :\` **${scrimTypeToString(scrim.scrimType)}**
            \`Mode    :\` **${modeToString(scrim.mode)}**
            \`Games   :\` **${await this.scrimService.getNumGames(scrim)}**
            ${scrim.authorCanHost ? `\`Hosted  :\` **${scrim.isHosted}**` : ""}
            ${scrim.authorCanHost ? `\`League  :\` **${scrim.league}**` : ""}`;
        return [title, text, true];
    }

    async getEmbedFieldPleaseNote(): Promise<[string, string, true]> { 
        return [
            "Please Note",
            "Bots cannot remove DM reactions, so you must un-press then re-press buttons.",
            true
        ];
    }

    async getEmbedFieldConfirmation(): Promise<[string, string]> { 
        return [
            "Are you sure?",
            "Press ☑️ to complete.\nPress 🚫 to cancel."
        ];
    }

    async prepareSetupEmbed(scrim: ScrimInternal, message: Message): Promise<void> {
        for (const reaction of await this.getEmbedReactions(scrim)) {
            await message.react(reaction);
        }
        return;
    }

    async getSetupEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle(await this.getEmbedTitle())
            .setDescription(await this.getEmbedDescription());

        if (scrim.authorCanHost) {
            embed
                .addField(...(await this.getEmbedFieldCanHost()))
                .addField("\u200b", "\u200b");
        }

        embed
            .addField(...(await this.getEmbedFieldDoubles()))
            .addField(...(await this.getEmbedFieldStandard()))
            .addField("\u200b", "\u200b", true);

        if (scrim.scrimType === ScrimType.COMPETITIVE ||
            scrim.scrimType === ScrimType.CASUAL) {
            embed
                .addField(...(await this.getEmbedFieldBo5()))
                .addField(...(await this.getEmbedFieldBo7()))
                .addField("\u200b", "\u200b", true);
        }

        embed
            .addField(...(await this.getEmbedFieldRoundRobin()))
            .addField(...(await this.getEmbedFieldCasual()));

        if (await this.seasonService.getCurrentSeason()) {
            embed.addField(...(await this.getEmbedFieldCompetitive()));
        }

        embed
            .addField("\u200b", "\u200b")
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPleaseNote()));

        return embed;
    }

    async getSetupEmbedCompact(scrim: ScrimInternal): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle(await this.getEmbedTitle())
            .setDescription(await this.getEmbedDescription());

        if (scrim.authorCanHost) {
            embed.addField(...(await this.getEmbedFieldCanHost()));
        }

        embed.addField(...(await this.getEmbedFieldMode()));
            
        if (scrim.scrimType === ScrimType.COMPETITIVE ||
            scrim.scrimType === ScrimType.CASUAL) {
            embed.addField(...(await this.getEmbedFieldNumGames()));
        }

        embed
            .addField(...(await this.getEmbedFieldScrimType()))
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPleaseNote()));

        embed;

        return embed;
    }

    async prepareConfirmationEmbed(message: Message): Promise<void> {
        for (const reaction of await this.getEmbedConfirmationReactions()) {
            await message.react(reaction);
        }
        return;
    }

    async getConfirmationEmbed(scrim: ScrimInternal): Promise<MessageEmbed> { 
        const embed = await this.getSetupEmbed(scrim);
        embed.addField(...(await this.getEmbedFieldConfirmation()));
        return embed;
    }

    async getCompleteEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .setTitle("Setup complete.")
            .setDescription(`This scrim is now waiting for players to join.\nSee the post in ${await this.scrimChannelService.getScrimChannel()}.`)
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
        return embed;
    }
}