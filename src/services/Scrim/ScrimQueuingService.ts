import {Message, MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimType, scrimTypeToString} from "../../models/db/Enums/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IPlayerService} from "../Player/PlayerService";
import {Unicode} from "../../models/db/Enums/Unicode";
import {League} from "../../models/db/Enums/League";

export interface IScrimQueuingService {
    setupQueuingEmbed(scrim: ScrimInternal, message: Message): Promise<void>;

    setupConfirmPingsEmbed(message: Message): Promise<void>;

    getQueuingEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getConfirmPingsEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getGenericEmbed(scrim: ScrimInternal, reason: string, settings?: GenericEmbedSettings | boolean): Promise<MessageEmbed>;

    getBaseEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;
}

@injectable()
export class ScrimQueuingService implements IScrimQueuingService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;

    async setupQueuingEmbed(scrim: ScrimInternal, message: Message): Promise<void> {
        // stop reacting if they confirm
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
        const embed = (await this.getBaseEmbed(scrim))
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldReactionDescriptions(scrim)));

        if (scrim.isHostedByAuthor) {
            embed.addField(...(await this.getEmbedFieldHost(scrim)));
        }

        if (await this.scrimInternalService.isFull(scrim)) {
            embed.addField(...(await this.getEmbedFieldIsFull()));
        } else {
            embed.addField(...(await this.getEmbedFieldHelpInfo(scrim)));
        }

        return embed;
    }

    async getConfirmPingsEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        return (await this.getBaseEmbed(scrim))
            .setDescription(await this.getEmbedConfirmPingsDescription(scrim))
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
    }

    async getBaseEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        return new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(
                scrim.scrimType === ScrimType.CASUAL
                    ? League.UNKNOWN
                    : scrim.league
            ))
            .setThumbnail(await this.brandingService.getLeagueBadge(
                scrim.scrimType === ScrimType.CASUAL
                    ? League.UNKNOWN
                    : scrim.league
            ))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp();
    }

    async getGenericEmbed(scrim: ScrimInternal, reason: string, settings: GenericEmbedSettings | boolean = true): Promise<MessageEmbed> {
        const embed = (await this.getBaseEmbed(scrim));

        if (typeof settings === "boolean") {
            embed.setTitle(reason);
            if (settings) {
                embed.addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
            }
        }
        else {
            if (settings.title) {
                embed.setTitle(settings.title);
                embed.setDescription(reason);
            }
            else { 
                embed.setTitle(reason);
            }
            if (settings.fields) { 
                for (const field of settings.fields) { 
                    embed.addField(...field);
                }
            }
            if (settings.includeSettings) {
                if (settings.fields && settings.fields.length) { 
                    for (let i = 0; i < 3 % settings.fields.length; i++) {
                        embed.addField(Unicode.ZERO_WIDTH_SPACE, Unicode.ZERO_WIDTH_SPACE, true);
                    }
                }
                embed.addField(...(await this.getEmbedFieldCurrentOptions(scrim)));
            }
        }

        return embed;
    }

    private async getQueuingEmbedReactions(scrim: ScrimInternal): Promise<Array<string>> {
        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
        } else {
            return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CHECKMARK_BLUE}`, `${Unicode.CANCEL}`];
        }
    }

    private async getConfirmPingsEmbedReactions(): Promise<Array<string>> {
        return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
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
             \`Games   :\` **${await this.scrimInternalService.getNumGamesString(scrim)}**
             \`Players :\` **${scrim.playerDiscordIds.length} / ${await this.scrimInternalService.getNumSpots(scrim)}**`,
            true
        ];
    }

    private async getEmbedFieldReactionDescriptions(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        const title = Unicode.ZERO_WIDTH_SPACE;
        let text;
        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            text = `Press ${Unicode.CHECKMARK_GREEN} to join this scrim.
            Press ${Unicode.CANCEL} to leave this scrim.`;
        } else {
            text = `Press ${Unicode.CHECKMARK_GREEN} to join this scrim.
            Press ${Unicode.CHECKMARK_BLUE} to join with a team.
            Press ${Unicode.CANCEL} to leave this scrim.`;
        }

        return [title, text, true];
    }

    private async getEmbedFieldHost(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        const player = await this.playerService.getPlayerByDiscordId(scrim.hostDiscordId, true);
        return [
            "Host",
            `\`Name    :\` ${player.name}
             \`Team    :\` ${player.team.name}`,
            true
        ];
    }

    private async getEmbedFieldHelpInfo(scrim: ScrimInternal): Promise<[string, string]> {
        const title = Unicode.ZERO_WIDTH_SPACE;
        let text;
        switch (scrim.scrimType) {
            case ScrimType.COMPETITIVE:
                text = `${scrimTypeToString(scrim.scrimType)} (Best Of series) | Joinable by ${await this.brandingService.toProperCase(scrim.league)} League only | **Replays required**`;
                break;

            case ScrimType.ROUND_ROBIN:
                text = `${scrimTypeToString(scrim.scrimType)} | Joinable by ${await this.brandingService.toProperCase(scrim.league)} League only | **Replays required**`;
                break;

            case ScrimType.CASUAL:
                text = `${scrimTypeToString(scrim.scrimType)} | Joinable by anyone | Replays not required`;
                break;

            default:
                text = Unicode.ZERO_WIDTH_SPACE;
                break;
        }

        return [title, text];
    }
}

export abstract class GenericEmbedSettings {
    title?: string;
    fields?: Array<[string, string, boolean]>;
    includeSettings?: boolean = true;
}