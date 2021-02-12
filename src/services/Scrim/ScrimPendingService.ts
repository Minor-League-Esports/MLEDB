import {Message, MessageEmbed, Snowflake} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {Unicode} from "../../models/db/Enums/Unicode";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimType, scrimTypeToString} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";

export interface IScrimPendingService {
    getLobbyPendingEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getLobbyCollectionEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getLobbyInfoEmbed(scrim: ScrimInternal, playerId: Snowflake): Promise<MessageEmbed>;

    getPendingEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    getReplayConfirmationEmbed(scrim: ScrimInternal): Promise<MessageEmbed>;

    setupReplayConfirmationEmbed(message: Message): Promise<void>;
}

@injectable()
export class ScrimPendingService implements IScrimPendingService { 
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;

    private async getReplayConfirmationEmbedReactions(): Promise<Array<string>> {
        return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
    }

    private async getEmbedFieldCurrentOptions(scrim: ScrimInternal): Promise<[string, string]> {
        return [
            "Current Settings",
            `\`Format  :\` **${scrimTypeToString(scrim.scrimType)}**
             \`Mode    :\` **${modeToString(scrim.mode)}**
             \`Games   :\` **${await this.scrimInternalService.getNumGames(scrim)}**`
        ];
    }

    private async getEmbedFieldPlayers(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        return [
            "Players",
            (await this.scrimInternalService.getPlayers(scrim)).map(p => p.name).sort().join("\n"),
            true
        ];
    }

    private async getEmbedFieldTeamBlue(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        return [
            "Blue Team",
            (await this.scrimInternalService.getTeamBlue(scrim)).map(p => p.name).sort().join("\n") as string,
            true
        ];
    }

    private async getEmbedFieldTeamOrange(scrim: ScrimInternal): Promise<[string, string, boolean]> {
        return [
            "Orange Team",
            (await this.scrimInternalService.getTeamOrange(scrim)).map(p => p.name).sort().join("\n") as string,
            true
        ];
    }

    private async getEmbedFieldGameOrder(scrim: ScrimInternal): Promise<[string, string]> { 
        return [
            "Game Order",
            `${scrim.gameOrder.map((game, i) => `\`Game ${i + 1}:\` ${game.map(team => team.map(player => `<@${player}>`).join(" ")).join(" vs ")}`).join("\n")}`
        ];
    }

    private async getEmbedFieldLobbyInfo(scrim: ScrimInternal): Promise<[string, string]> {
        return [
            "Lobby Information",
            `\`Name:\` **${scrim.lobbyName || "NOT_SET"}**
             \`Pass:\` **${scrim.lobbyPass || "NOT_SET"}**`
        ];
    }

    private async getEmbedFieldLobbyCreator(): Promise<[string, string]> { 
        return [
            "You are the scrim creator, so you must create the lobby.",
            "Consider doing something if nobody shows up."
        ];
    }

    private async getEmbedFieldAwaitingLobby(): Promise<[string, string]> { 
        return [
            "The scrim creator is making the lobby now.",
            "You should be able to join shortly."
        ];
    }

    private async getEmbedFieldLobbyInstructions(): Promise<[string, string]> {
        return [
            "Please create the lobby in-game for your scrim.",
            "You will now be prompted for the lobby name and password."
        ];
    }

    private async getEmbedFieldRequestName(): Promise<[string, string]> {
        return [
            "Please enter the **name** of the lobby...",
            Unicode.ZERO_WIDTH_SPACE
        ];
    }

    private async getEmbedFieldRequestPass(): Promise<[string, string]> {
        return [
            "Please enter the **password** of the lobby...",
            Unicode.ZERO_WIDTH_SPACE
        ];
    }

    private async getEmbedFieldConfirmation(): Promise<[string, string]> {
        return [
            "Please verify that the lobby information here is correct.",
            "Send `(y/n)` to continue."
        ];
    }

    private async getLobbyInfoDescription(scrim: ScrimInternal): Promise<string> { 
        switch (scrim.scrimType) { 
            case ScrimType.CASUAL:
                return `This is a ${scrimTypeToString(scrim.scrimType)} scrim, so we **do not** need replays, good luck have fun!`;
            
            default:
                return `When the scrim is finished, please ensure somebody uploads replays to ${await this.scrimChannelService.getReportChannel()}.`;
        }
    }

    async getLobbyPendingEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setTitle("Waiting for lobby name and password from scrim creator...")
            .setDescription("Somebody is setting up the lobby, you will be DMed the info shortly.")
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp();
        return embed;
    }

    async getLobbyCollectionEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .addField(...(await this.getEmbedFieldLobbyInfo(scrim)))
            .addField(...(await this.getEmbedFieldLobbyInstructions()))
            .addField(Unicode.ZERO_WIDTH_SPACE, Unicode.ZERO_WIDTH_SPACE);
        
        if (!scrim.lobbyName) { 
            embed.addField(...(await this.getEmbedFieldRequestName()));
            return embed;
        }

        if (!scrim.lobbyPass) {
            embed.addField(...(await this.getEmbedFieldRequestPass()));
        }
        else { 
            embed.addField(...(await this.getEmbedFieldConfirmation()));
        }
        
        return embed;
    }

    async getLobbyInfoEmbed(scrim: ScrimInternal, playerId: Snowflake): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setTitle("Your queue is almost complete!")
            .setDescription(await this.getLobbyInfoDescription(scrim))
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPlayers(scrim)));
        
        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            embed.addField(...(await this.getEmbedFieldGameOrder(scrim)));
        }
        else { 
            embed
                .addField(...(await this.getEmbedFieldTeamBlue(scrim)))
                .addField(...(await this.getEmbedFieldTeamOrange(scrim)));
        }

        embed.addField(...(await this.getEmbedFieldLobbyInfo(scrim)));
        
        if (playerId === scrim.authorDiscordId) {
            embed.addField(...(await this.getEmbedFieldLobbyCreator()));
            return embed;
        }
        else { 
            embed.addField(...(await this.getEmbedFieldAwaitingLobby()));
        }

        return embed;
    }

    async getPendingEmbed(scrim: ScrimInternal): Promise<MessageEmbed> { 
        const embed = new MessageEmbed()
            .setTitle("Awaiting results...")
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPlayers(scrim)))
            .addField(...(await this.getEmbedFieldTeamBlue(scrim)))
            .addField(...(await this.getEmbedFieldTeamOrange(scrim)));
        return embed;
    }

    async getReplayConfirmationEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const replays = await this.scrimInternalService.getSeriesReplays(scrim, true);
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp();

        /**
         * We need to display enough data for the players to verify the replays were correct.
         *
         * Win / Loss per player
         * MVPR per player
         * Scoreline for each game
         */
        
        /**
         * This ends up looking like...
         * 
         * Game Results
         * BLUE 3-2
         * BLUE 4-2
         * ORANGE 2-0
         * BLUE 1-0
         */
        embed.addField(
            "Game Results",
            `${replays.map(e => { 
                return `${e.winningColor} ${e.teamStats.getItems().map(t => t.goals).sort((a, b) => a - b).join("-")}`;
            }).join("\n")}`
        );
        
        return embed;
    }

    async setupReplayConfirmationEmbed(message: Message): Promise<void> {
        for (const reaction of await this.getReplayConfirmationEmbedReactions()) {
            await message.react(reaction);
        }
        return;
    }
}