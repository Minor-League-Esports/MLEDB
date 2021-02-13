import {Message, MessageEmbed, Snowflake} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {Unicode} from "../../models/db/Enums/Unicode";
import {Player} from "../../models/db/Player/Player.type";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimType, scrimTypeToString} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";

class SeriesPlayerRecord {
    player: Player;
    goals = 0;
    assists = 0;
    saves = 0;
    shots = 0;
    games = 0;
    wins = 0;
    losses = 0;

    constructor(player: Player, replays: Array<SeriesReplay>) {
        this.player = player;
        for (const replay of replays) {
            for (const player of replay.playerCoreStats.getItems()) {
                if (player.player.discordId !== this.player.discordId) {
                    continue;
                }
                this.goals += player.goals;
                this.assists += player.assists;
                this.saves += player.saves;
                this.shots += player.shots;

                this.games++;
                player.color === replay.winningColor
                    ? this.wins++
                    : this.losses++;
            }
        }
    }

    mvpr = () => ((this.goals + (this.assists * 0.75) + (this.saves * 0.6) + (this.shots / 3)) / this.games).toPrecision(3).padStart(6, " ");
}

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

    async getLobbyPendingEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        return new MessageEmbed()
            .setTitle("Waiting for lobby name and password from scrim creator...")
            .setDescription("Somebody is setting up the lobby, you will be DMed the info shortly.")
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp();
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
        } else {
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
        } else {
            embed
                .addField(...(await this.getEmbedFieldTeamBlue(scrim)))
                .addField(...(await this.getEmbedFieldTeamOrange(scrim)));
        }

        embed.addField(...(await this.getEmbedFieldLobbyInfo(scrim)));

        if (playerId === scrim.authorDiscordId) {
            embed.addField(...(await this.getEmbedFieldLobbyCreator()));
            return embed;
        } else {
            embed.addField(...(await this.getEmbedFieldAwaitingLobby()));
        }

        return embed;
    }

    async getPendingEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const output = new MessageEmbed()
            .setTitle("Awaiting results...")
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPlayers(scrim)));
        if(scrim.scrimType !== ScrimType.ROUND_ROBIN) {
            return output
                .addField(...(await this.getEmbedFieldTeamBlue(scrim)))
                .addField(...(await this.getEmbedFieldTeamOrange(scrim)));
        } else {
            return output;
        }
    }

    async getReplayConfirmationEmbed(scrim: ScrimInternal): Promise<MessageEmbed> {
        const replays = await this.scrimInternalService.getSeriesReplays(scrim, true);
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp();

        const playerRecords: Array<SeriesPlayerRecord> = (await this.scrimInternalService.getPlayers(scrim))
            .map(e => new SeriesPlayerRecord(e, replays))
            .sort((a, b) => {
                return b.wins !== a.wins
                    ? b.wins - a.wins
                    : Number(b.mvpr()) - Number(a.mvpr());
            });

        /**
         * This ends up looking like...
         *
         * Game Results
         * BLUE 3-2
         * BLUE 4-2
         * BLUE 1-0 (OT: 14s)
         */
        embed.addField(
            "Game Results",
            `${replays.map(e => {
                return `${e.winningColor} ${e.teamStats.getItems().map(t => t.goals).sort((a, b) => a - b).join("-")} (${e.duration}s${e.overtime ? ` OT: ${e.overtimeSeconds}` : ""})`;
            }).join("\n")}`,
            true
        );

        /**
         * This ends up looking like...
         *
         * `(3-0) 42.069` Riz
         * `(1-2)  6.969` Peytoneli
         * `(1-2)  5.696` Adi
         * `(1-2)  4.969` SovietShark
         *
         * man you guys suck lol
         */
        embed.addField(
            "Player Results",
            `${playerRecords.map(e => `\`(${e.wins}-${e.losses}) ${e.mvpr()}\` ${e.player.name}`).join("\n")}`,
            true
        );

        return embed;
    }

    async setupReplayConfirmationEmbed(message: Message): Promise<void> {
        for (const reaction of await this.getReplayConfirmationEmbedReactions()) {
            await message.react(reaction);
        }
        return;
    }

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
}