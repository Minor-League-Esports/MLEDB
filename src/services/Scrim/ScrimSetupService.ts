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
import { Unicode } from "../../models/db/Enums/Unicode";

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
        
    private async getEmbedReactions(scrim: ScrimInternal): Promise<Array<string>> {
        const reactions = [
            `${Unicode.CHECKMARK_GREEN}`,
            `${Unicode.CANCEL}`,
            `${Unicode.NUM_TWO}`,
            `${Unicode.NUM_THREE}`,
            `${Unicode.NUM_FIVE}`,
            `${Unicode.NUM_SEVEN}`,
            `${Unicode.LETTER_ABCD}`,
            `${Unicode.HANDS_HANDSHAKE}`
        ];
        if (await this.seasonService.getCurrentSeason()) {reactions.push(`${Unicode.HANDS_MUSCLE}`);}
        if (scrim.authorCanHost) {reactions.push(`${Unicode.CREDIT_CARD}`);}

        return reactions;
    }

    private async getEmbedConfirmationReactions(): Promise<Array<string>> { 
        return [`${Unicode.CHECKMARK_BLUE}`];
    }

    private async getEmbedTitle(): Promise<string> { 
        return "MLE Scrim Setup";
    }

    private async getEmbedDescription(): Promise<string> {
        return `Set your queue preferences.
                Press ${Unicode.CHECKMARK_GREEN} to complete. You will be asked for confirmation.
                Press ${Unicode.CANCEL} to cancel.`;
    }

    private async getEmbedFieldMode(): Promise<[string, string, boolean]> { 
        const title = "Game Mode";
        const text = [`${Unicode.NUM_TWO} - Doubles`, `${Unicode.NUM_THREE} - Standard`];
        return [title, text.join("\n"), true];
    }

    private async getEmbedFieldNumGames(): Promise<[string, string, boolean]> {
        const title = "Game Count";
        const text = [`${Unicode.NUM_FIVE} - Best of 5`, `${Unicode.NUM_SEVEN} - Best of 7`];
        return [title, text.join("\n"), true];
    }

    private async getEmbedFieldScrimType(): Promise<[string, string]> {
        const title = "Scrim Type";
        const text = [
            `${Unicode.LETTER_ABCD} \`Round Robin\` - Play with different combos.`,
            `${Unicode.HANDS_HANDSHAKE} \`Casual     \` - Play without league requirements or Elo.`,
            `${Unicode.HANDS_MUSCLE} \`Competitive\` - Play competitively, solo or with a team.`
        ];
        // Done this way to make ^that line up correctly here
        if (!(await this.seasonService.getCurrentSeason())) {text.pop();}

        return [title, text.join("\n")];
    }

    private async getEmbedFieldDoubles(): Promise<[string, string, boolean]> {
        return [
            `${Unicode.NUM_TWO} - Doubles`,
            "Play 2s",
            true
        ];
    }

    private async getEmbedFieldStandard(): Promise<[string, string, boolean]> {
        return [
            `${Unicode.NUM_THREE} - Standard`,
            "Play 3s",
            true
        ];
    }

    private async getEmbedFieldBo5(): Promise<[string, string, boolean]> {
        return [
            `${Unicode.NUM_FIVE}`,
            "Create a Best of 5 Scrim",
            true
        ];
    }

    private async getEmbedFieldBo7(): Promise<[string, string, boolean]> {
        return [
            `${Unicode.NUM_SEVEN}`,
            "Create a Best of 7 Scrim",
            true
        ];
    }

    private async getEmbedFieldCasual(): Promise<[string, string, boolean]> {
        return [
            `${Unicode.HANDS_HANDSHAKE}`,
            "This will not impact Elo or eligibility, and have no league requirements.",
            true
        ];
    }

    private async getEmbedFieldCompetitive(): Promise<[string, string, boolean]> {
        return [
            `${Unicode.HANDS_MUSCLE}`,
            "Play a competitive best-of series, solo or with a team.",
            true
        ];
    }

    private async getEmbedFieldRoundRobin(): Promise<[string, string, boolean]> {
        return [
            `${Unicode.LETTER_ABCD}`,
            "Play games with different combinations of players.",
            true
        ];
    }

    private async getEmbedFieldCanHost(): Promise<[string, string]> { 
        return [
            `${Unicode.CREDIT_CARD} - Host a Scrim`,
            "Host this scrim without playing in it. Useful for try outs."
        ];
    }

    private async getEmbedFieldCurrentOptions(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        const title = "Current Settings";
        const text =
            `\`Format  :\` **${scrimTypeToString(scrim.scrimType)}**
            \`Mode    :\` **${modeToString(scrim.mode)}**
            \`Games   :\` **${await this.scrimService.getNumGames(scrim)}**
            ${scrim.authorCanHost ? `\`Hosted  :\` **${scrim.isHosted}**` : ""}`;
        return [title, text, true];
    }

    private async getEmbedFieldPleaseNote(): Promise<[string, string, true]> { 
        return [
            "Please Note",
            "Bots cannot remove DM reactions, so you must un-press then re-press buttons.",
            true
        ];
    }

    private async getEmbedFieldConfirmation(): Promise<[string, string]> { 
        return [
            "Are you sure?",
            `Press ${Unicode.CHECKMARK_BLUE} to complete.\nPress ${Unicode.CANCEL} to cancel.`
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
                .addField(Unicode.ZERO_WIDTH_SPACE, Unicode.ZERO_WIDTH_SPACE);
        }

        embed
            .addField(...(await this.getEmbedFieldDoubles()))
            .addField(...(await this.getEmbedFieldStandard()))
            .addField(Unicode.ZERO_WIDTH_SPACE, Unicode.ZERO_WIDTH_SPACE, true);

        if (scrim.scrimType === ScrimType.COMPETITIVE ||
            scrim.scrimType === ScrimType.CASUAL) {
            embed
                .addField(...(await this.getEmbedFieldBo5()))
                .addField(...(await this.getEmbedFieldBo7()))
                .addField(Unicode.ZERO_WIDTH_SPACE, Unicode.ZERO_WIDTH_SPACE, true);
        }

        embed
            .addField(...(await this.getEmbedFieldRoundRobin()))
            .addField(...(await this.getEmbedFieldCasual()));

        if (await this.seasonService.getCurrentSeason()) {
            embed.addField(...(await this.getEmbedFieldCompetitive()));
        }

        embed
            .addField(Unicode.ZERO_WIDTH_SPACE, Unicode.ZERO_WIDTH_SPACE)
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