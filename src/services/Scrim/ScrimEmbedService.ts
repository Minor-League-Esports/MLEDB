import { Message, Snowflake } from "discord.js";
import { inject, injectable } from "inversify";
import { Color } from "../../models/db/Enums/Color";
import { League } from "../../models/db/Enums/League";
import { modeToString } from "../../models/db/Enums/Mode";
import { Platform } from "../../models/db/Enums/Platform";
import { ScrimType, scrimTypeToString } from "../../models/db/Enums/ScrimType";
import { Unicode } from "../../models/db/Enums/Unicode";
import { ScrimInternal } from "../../models/internal/Scrim/Scrim";
import { IBrandingService } from "../Branding/BrandingService";
import { IDiscordEmbedService, IEmbedOpts, IFieldOpts } from "../DiscordEmbedService/DiscordEmbedService";
import { ILogService } from "../Log/LogService";
import { IPlayerService } from "../Player/PlayerService";
import { ISeasonService } from "../Season/SeasonService";
import { TYPES } from "../types";
import { IScrimChannelService } from "./ScrimChannelService";
import { IScrimInternalService } from "./ScrimInternalService";
import { IScrimManagerService } from "./ScrimManagerService";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { BotPrefixes } from "../../models/db/Enums/BotPrefixes";

export interface IScrimEmbedService {
    getOptsFailedToDm(): Promise<IEmbedOpts>;

    getOptsSetup(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsSetupConfirm(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsSetupComplete(scrim: ScrimInternal): Promise<IEmbedOpts>;

    prepMessageSetup(scrim: ScrimInternal, message: Message): Promise<void>;

    prepMessageSetupConfirm(message: Message): Promise<void>;

    getOptsQueuing(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsQueuingWithTitle(scrim: ScrimInternal, title: string, desc?: string): Promise<IEmbedOpts>;

    getOptsQueuingConfirmPings(scrim: ScrimInternal): Promise<IEmbedOpts>;

    prepMessageQueuing(scrim: ScrimInternal, message: Message): Promise<void>;

    prepMessageQueuingConfirmPings(message: Message): Promise<void>;

    getFieldCurrentOptions(scrim: ScrimInternal, withLink?: boolean): Promise<IFieldOpts>;

    getOptsPending(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsQueuePoppedInit(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsQueuePoppedConfirm(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsQueuePoppedCancel(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsQueuePoppedTimeOut(scrim: ScrimInternal): Promise<IEmbedOpts>;

    getOptsLobbyInfo(scrim: ScrimInternal, playerId: Snowflake): Promise<IEmbedOpts>;

    getOptsPendingReplayConfirm(scrim: ScrimInternal): Promise<IEmbedOpts>;

    prepMessagePendingReplayConfirm(message: Message): Promise<void>;

    getOptsSavingReplays(scrim: ScrimInternal): Promise<IEmbedOpts>;
}

@injectable()
export class ScrimEmbedService implements IScrimEmbedService {
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @inject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @inject(TYPES.ScrimChannelService) scs: IScrimChannelService;
    @inject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    async getOptsFailedToDm(): Promise<IEmbedOpts> {
        return {
            title: "I was unable to send you a DM.",
            desc: "Usually, this means you have disabled DMs from mutual server members.\nUnfortunately, I cannot yet support users with DMs disabled in the scrim funnel.\nPlease enable DMs from mutual server members to play.\n\n`Discord Settings -> Privacy & Safety -> Allow direct messages from server members`",
        };
    }

    /**
     * SETUP STAGE METHODS
     */

    async getOptsSetup(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const desc = `
Set your queue preferences.
Press the corresponding reactions to toggle options.

Press ${Unicode.CHECKMARK_GREEN} to complete. You will be asked for confirmation.
Press ${Unicode.CANCEL} to cancel.
${Unicode.ZERO_WIDTH_SPACE}`;

        const fields: Array<IFieldOpts> = [];

        // Three fields in a row, only for hosts
        if (scrim.authorCanHost) {
            fields.push(await this.getFieldCanHost());
            fields.push(await this.getFieldLeagues());
            fields.push({ inline: true });
        }

        // Three fields in a row, where the middle might be blank
        fields.push(await this.getFieldMode());
        if (scrim.scrimType === ScrimType.BEST_OF) {
            fields.push(await this.getFieldNumGames());
        } else {
            fields.push({ inline: true });
        }
        fields.push({ inline: true });

        // One field in row
        fields.push(await this.getFieldScrimType());

        // Three fields in a row
        fields.push(await this.getFieldCurrentOptions(scrim, false));
        fields.push(await this.getFieldPleaseNoteDms());

        if (scrim.authorCanHost) {
            fields.push({
                name: "Please Note",
                text: `Scrims must be set to\n${Unicode.HANDS_MUSCLE} - Competitive\nto be hosted for a specific league.`,
                inline: true,
            });
        }

        return {
            title: "MLE Scrim Setup",
            desc: desc,
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsSetupConfirm(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const opts = await this.getOptsSetup(scrim);
        opts.fields?.push(await this.getFieldSetupConfirmation());
        return opts;
    }

    async getOptsSetupComplete(scrim: ScrimInternal): Promise<IEmbedOpts> {
        return {
            title: "Setup complete.",
            desc: `This scrim is now waiting for players to join.\nSee the post in ${await this.scs.getScrimChannel(
                scrim.isCasual ? League.UNKNOWN : scrim.league
            )}.\n\nScrims sit open for 40 minutes between each player collection before timing out and cancelling.)\n\n**Ensure that the account you are playing on has been reported, replays will not be accepted if you do not. (You can use \`${
                BotPrefixes.EMILIO
            }addAccount\` to report a new one)**`,
            fields: [await this.getFieldCurrentOptions(scrim)],
            league: scrim.league,
        };
    }

    async prepMessageSetup(scrim: ScrimInternal, message: Message): Promise<void> {
        try {
            const leagueReacts = [
                Unicode.LETTER_P,
                Unicode.LETTER_M,
                Unicode.LETTER_C,
                Unicode.LETTER_A,
                Unicode.LETTER_F,
            ];
            const reactions = [...(await this.getSetupReactions(scrim))];
            if (scrim.authorCanHost) {
                reactions.push(...leagueReacts);
            }

            for (const reaction of reactions) {
                await message.react(reaction);
            }
        } catch (e) {
            await this.ls.reportException(e, `${scrim.state} Error while preparing setup embed.`);
        }
        return;
    }

    async prepMessageSetupConfirm(message: Message): Promise<void> {
        try {
            for (const reaction of await this.getEmbedConfirmationReactions()) {
                await message.react(reaction);
            }
        } catch (e) {
            await this.ls.reportException(e, "Error while preparing setup confirmation embed.");
        }
        return;
    }

    private async getSetupReactions(scrim: ScrimInternal): Promise<Array<string>> {
        const reactions = [
            `${Unicode.CHECKMARK_GREEN}`,
            `${Unicode.CANCEL}`,
            `${Unicode.HANDS_HANDSHAKE}`,
            `${Unicode.HANDS_MUSCLE}`,
            `${Unicode.PERSON_TWO}`,
            `${Unicode.PERSON_THREE}`,
            `${Unicode.NUM_FIVE}`,
            `${Unicode.NUM_SEVEN}`,
            `${Unicode.LETTER_ABCD}`,
            `${Unicode.ELEVATOR}`,
        ];
        if (scrim.authorCanHost) {
            reactions.push(`${Unicode.PERSON_SILHOUETTE}`);
        }

        return reactions;
    }

    private async getEmbedConfirmationReactions(): Promise<Array<string>> {
        return [`${Unicode.CHECKMARK_BLUE}`];
    }

    private async getFieldMode(): Promise<IFieldOpts> {
        return {
            name: "Game Mode",
            text: `${Unicode.PERSON_TWO} - Doubles\n${Unicode.PERSON_THREE} - Standard`,
            inline: true,
        };
    }

    private async getFieldNumGames(): Promise<IFieldOpts> {
        return {
            name: "Game Count",
            text: `${Unicode.NUM_FIVE} - Best of 5\n${Unicode.NUM_SEVEN} - Best of 7`,
            inline: true,
        };
    }

    private async getFieldScrimType(): Promise<IFieldOpts> {
        const title = "Scrim Type";
        const text = [
            `${Unicode.HANDS_HANDSHAKE} \`Casual     \` - No league restrictions, Elo, or eligibility.`,
            `${Unicode.HANDS_MUSCLE} \`Competitive\` - Only your own league can play, impacts Elo.`,
            `${Unicode.LETTER_ABCD} \`Round Robin\` - Play with different combos.`,
            `${Unicode.ELEVATOR} \`Best Of    \` - Play a Best Of series, solo or with a team.`,
        ];

        return {
            name: title,
            text: text.join("\n"),
        };
    }

    private async getFieldCanHost(): Promise<IFieldOpts> {
        return {
            name: `${Unicode.PERSON_SILHOUETTE} - Host a Scrim`,
            text: "Host this scrim without playing in it. Useful for try outs.",
            inline: true,
        };
    }

    private async getFieldLeagues(): Promise<IFieldOpts> {
        const title = "League";
        const text = [
            `${Unicode.LETTER_P} Premier`,
            `${Unicode.LETTER_M} Master`,
            `${Unicode.LETTER_C} Champion`,
            `${Unicode.LETTER_A} Academy`,
            `${Unicode.LETTER_F} Foundation`,
        ];

        return {
            name: title,
            text: text.join("\n"),
            inline: true,
        };
    }

    async getFieldCurrentOptions(scrim: ScrimInternal, withLink = true): Promise<IFieldOpts> {
        const url = withLink ? (await this.sis.getQueueMessage(scrim))?.url : undefined;
        const title = "Current Settings";
        // Check to see if Scrim message exists, if so then add link to it on already in a scrim message.
        // AsOf 3-28 Cannot not exist as deleting message cancels scrim.
        const text = `\`Mode    :\` **${modeToString(scrim.mode)}**
             \`Type    :\` **${scrimTypeToString(scrim.scrimType)}**
             \`Games   :\` **${await this.sis.getNumGamesString(scrim)}**
            ${url ? `\`Scrim   :\` **[Open Scrim Message](${url})**` : ""}           
            ${scrim.authorCanHost ? `\`Hosted  :\` **${scrim.isHostedByAuthor}**` : ""}
            ${
                scrim.isCasual
                    ? `${Unicode.HANDS_HANDSHAKE} **Casual**\n*No elo*\n*No eligibility*`
                    : `${Unicode.HANDS_MUSCLE} **Competitive**\n*Will affect elo*\n*Will affect eligibility*`
            }`;
        return {
            name: title,
            text: text,
            inline: true,
        };
    }

    private async getFieldPleaseNoteDms(): Promise<IFieldOpts> {
        return {
            name: "Please Note",
            text: "Bots cannot remove DM reactions, so you must un-press then re-press buttons.",
            inline: true,
        };
    }

    private async getFieldSetupConfirmation(): Promise<IFieldOpts> {
        return {
            name: "Are you sure?",
            text: `Press ${Unicode.CHECKMARK_BLUE} to complete.\nPress ${Unicode.CANCEL} to cancel.`,
        };
    }

    /**
     * QUEUING STAGE METHODS
     */

    async getOptsQueuing(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const fields: Array<IFieldOpts> = [];

        fields.push(await this.getFieldQueuingOptions(scrim));
        fields.push({
            name: Unicode.ZERO_WIDTH_SPACE,
            text:
                scrim.scrimType === ScrimType.ROUND_ROBIN
                    ? `Press ${Unicode.CHECKMARK_GREEN} to join this scrim.\nPress ${Unicode.CANCEL} to leave this scrim.`
                    : `Press ${Unicode.CHECKMARK_GREEN} to join this scrim.\nPress ${Unicode.CHECKMARK_BLUE} to join with a team.\nPress ${Unicode.CANCEL} to leave this scrim.`,
            inline: true,
        });

        if (scrim.isHostedByAuthor) {
            const host = await this.sis.getHost(scrim);
            fields.push({
                name: "Host",
                text: `\`Name    :\` ${host.name}\n\`Team    :\` ${host.team.name}`,
            });
        }

        if (await this.sis.isFull(scrim)) {
            fields.push({
                name: "Scrim is full!",
                text: "This will disappear when the scrim is underway.",
            });
        } else {
            const casualText = scrim.isCasual ? "Casual scrim" : "Competitive scrim (eligibility and elo implications)";
            const joinableText = scrim.isCasual
                ? "Anyone can join"
                : `Only ${await this.brandingService.toProperCase(scrim.league)} League can join`;
            const replayText = scrim.isCasual ? "Replays not required" : "**Replays required!**";
            fields.push({
                name: Unicode.ZERO_WIDTH_SPACE,
                text: [casualText, joinableText, replayText].join("\n"),
            });
        }

        if (!scrim.isCasual && !(await this.sis.hasPcPlayer(scrim))) {
            fields.push({
                name: "This scrim requires a PC player.",
                text: "No PC players have joined yet, you won't be able to fill this scrim unless you have a PC account.",
                inline: true,
            });
        }

        return {
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsQueuingWithTitle(scrim: ScrimInternal, title: string, desc?: string): Promise<IEmbedOpts> {
        return {
            title: title,
            desc: desc || undefined,
            fields: [await this.getFieldQueuingOptions(scrim)],
            league: scrim.league,
        };
    }

    async getOptsQueuingConfirmPings(scrim: ScrimInternal): Promise<IEmbedOpts> {
        return {
            desc: `You have been added to a scrim by <@${
                (await this.sis.getCollectPingsFrom(scrim))?.discordId
            }>.\nPress ${Unicode.CHECKMARK_GREEN} to confirm.\nPress ${Unicode.CANCEL} to cancel.`,
            fields: [await this.getFieldQueuingOptions(scrim)],
            league: scrim.league,
        };
    }

    async prepMessageQueuing(scrim: ScrimInternal, message: Message): Promise<void> {
        for (const reaction of await this.getReactionsQueuing(scrim)) {
            await message.react(reaction);
        }
        return;
    }

    async prepMessageQueuingConfirmPings(message: Message): Promise<void> {
        for (const reaction of await this.getReactionsQueuingConfirmPing()) {
            await message.react(reaction);
        }
        return;
    }

    private async getReactionsQueuing(scrim: ScrimInternal): Promise<Array<string>> {
        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
        } else {
            return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CHECKMARK_BLUE}`, `${Unicode.CANCEL}`];
        }
    }

    private async getReactionsQueuingConfirmPing(): Promise<Array<string>> {
        return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
    }

    private async getFieldQueuingOptions(scrim: ScrimInternal): Promise<IFieldOpts> {
        const text = `
\`Mode    :\` **${modeToString(scrim.mode)}**
\`Type    :\` **${scrimTypeToString(scrim.scrimType)}**
\`Games   :\` **${await this.sis.getNumGamesString(scrim)}**
\`Players :\` **${scrim.playerDiscordIds.length} / ${await this.sis.getNumSpots(scrim)}**`;
        return {
            name: "Settings",
            text: text,
            inline: true,
        };
    }

    /**
     * PENDING STAGE METHODS
     */

    async getOptsPending(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const title = "Awaiting replays...";
        const fields: Array<IFieldOpts> = [await this.getFieldPendingPlayers(scrim)];

        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            fields.push(await this.getFieldGameOrder(scrim));
        } else {
            fields.push(await this.getFieldPendingTeamBlue(scrim));
            fields.push(await this.getFieldPendingTeamOrange(scrim));
        }

        fields.push(await this.getFieldCurrentOptions(scrim, false));

        return {
            title: title,
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsQueuePoppedInit(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const title = "Your queue has popped!";
        const desc =
            "You have 10 minutes to check in to this scrim.\n\n**Choosing to cancel, or failing to check in on time,** will result in a 12 hour scrim ban.\n\nOnce all players have checked in, you will all be DMed lobby info.";

        const fields: Array<IFieldOpts> = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));

        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsQueuePoppedConfirm(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const title = "You have checked into this scrim.";
        const desc = "You will receive lobby information once all players have checked in.";

        const fields: Array<IFieldOpts> = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));

        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsQueuePoppedCancel(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const title = "You have cancelled playing in this scrim.";
        const desc = "You will be unable to requeue for 24 hours.";

        const fields: Array<IFieldOpts> = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));

        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsQueuePoppedTimeOut(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const title = "You failed to check in to this scrim.";
        const desc = "You will be unable to requeue for 24 hours.";

        const fields: Array<IFieldOpts> = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));

        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsLobbyInfo(scrim: ScrimInternal, playerId: Snowflake): Promise<IEmbedOpts> {
        const title = "Your queue is almost complete!";
        const desc = scrim.isCasual
            ? "This is a casual scrim, so we **do not** need replays, good luck have fun!"
            : "REMINDER: Always verbally ensure somebody is responsible for saving and uploading replays!\nTo submit replays, DM me with `!qr` to open a submission thread.";

        const fields: Array<IFieldOpts> = [];

        if (playerId === scrim.hostDiscordId) {
            fields.push({
                name: "You are the scrim creator, so you must create the lobby.",
                text: "Feel free to contact the members of this scrim once you have created the lobby.",
            });
        } else {
            fields.push({
                name: "The scrim creator is making the lobby now.",
                text: "You should be able to join shortly.",
            });
        }

        const player = await this.playerService.getPlayerByDiscordId(playerId, ["accounts"]);
        if (player.accounts.getItems().find(a => a.platform === Platform.STEAM || a.platform === Platform.EPIC)) {
            fields.push({
                name: "You have a PC account, please save replays!",
                text: "Remember to always verbally ensure somebody is going to save and upload replays!",
            });
        }

        fields.push(await this.getFieldPendingPlayers(scrim));

        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            fields.push(await this.getFieldGameOrder(scrim));
        } else {
            fields.push(await this.getFieldPendingTeamBlue(scrim));
            fields.push(await this.getFieldPendingTeamOrange(scrim));
        }

        fields.push(await this.getFieldCurrentOptions(scrim, false));
        fields.push({
            name: "Lobby Information",
            text: `\`Name:\` **${scrim.lobbyName || "NOT_SET"}**\n\`Pass:\` **${scrim.lobbyPass || "NOT_SET"}**`,
            inline: true,
        });

        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league,
        };
    }

    async getOptsPendingReplayConfirm(scrim: ScrimInternal): Promise<IEmbedOpts> {
        const replays = await this.sis.getSeriesReplays(scrim);
        const playerRecords = await this.sis.getPlayerRecords(scrim);
        return {
            title: "Scrim Verification",
            desc: "Please ensure everything appears correct.",
            fields: [
                {
                    name: "Game Results",
                    text: `${replays
                        .map(e => {
                            if (!e.teamStatsArray) {
                                throw new Error("Expected teamStats Array not found!");
                            }
                            return `${e.winningColor === Color.BLUE ? "`BLU`" : "`ORG`"} ${e.teamStatsArray
                                .map(t => t.goals)
                                .sort((a, b) => b - a)
                                .join("-")} (${e.duration}s${e.overtime ? ` OT: ${e.overtimeSeconds}` : ""})`;
                        })
                        .join("\n")}`,
                },
                {
                    name: "Player Results",
                    text: `${playerRecords
                        .map(e => `\`(${e.wins}-${e.losses}) ${e.mvpr()}\` ${e.player.name}`)
                        .join("\n")}`,
                },
            ],
            league: scrim.league,
        };
    }

    async prepMessagePendingReplayConfirm(message: Message): Promise<void> {
        for (const reaction of await this.getReactionsPendingReplayConfirm()) {
            await message.react(reaction);
        }
        return;
    }

    async getOptsSavingReplays(scrim: ScrimInternal): Promise<IEmbedOpts> {
        return {
            title: "Attempting to save your scrim...",
            desc: "I am now attempting to save your scrim internally. This process may take upwards of a few minutes, thank you for your patience.\nIf more than 5 minutes pass in this state, please contact a developer.",
            league: scrim.league,
        };
    }

    private async getReactionsPendingReplayConfirm(): Promise<Array<string>> {
        return [`${Unicode.CHECKMARK_GREEN}`, `${Unicode.CANCEL}`];
    }

    private async getFieldPendingPlayers(scrim: ScrimInternal): Promise<IFieldOpts> {
        return {
            name: "Players",
            text:
                (await this.sis.getPlayers(scrim))
                    .map(p => p.name)
                    .sort()
                    .join("\n") || "No players",
            inline: true,
        };
    }

    private async getFieldGameOrder(scrim: ScrimInternal): Promise<IFieldOpts> {
        return {
            name: "Game Order",
            text:
                `${scrim.gameOrder
                    .map(
                        (game, i) =>
                            `\`G${i + 1}:\` ${game
                                .map(team => team.map(player => `<@${player}>`).join(" "))
                                .join("\n`vs:`")}`
                    )
                    .join("\n\n")}` || "No games",
        };
    }

    private async getFieldPendingTeamBlue(scrim: ScrimInternal): Promise<IFieldOpts> {
        return {
            name: "Blue Team",
            text:
                ((await this.sis.getTeamBlue(scrim))
                    .map(p => `<@${p.discordId}>`)
                    .sort()
                    .join("\n") as string) || "No players",
            inline: true,
        };
    }

    private async getFieldPendingTeamOrange(scrim: ScrimInternal): Promise<IFieldOpts> {
        return {
            name: "Orange Team",
            text:
                ((await this.sis.getTeamOrange(scrim))
                    .map(p => `<@${p.discordId}>`)
                    .sort()
                    .join("\n") as string) || "No players",
            inline: true,
        };
    }
}
