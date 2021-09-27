"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrimEmbedService = void 0;
const inversify_1 = require("inversify");
const Color_1 = require("../../models/db/Enums/Color");
const League_1 = require("../../models/db/Enums/League");
const Mode_1 = require("../../models/db/Enums/Mode");
const Platform_1 = require("../../models/db/Enums/Platform");
const ScrimType_1 = require("../../models/db/Enums/ScrimType");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const types_1 = require("../types");
const BotPrefixes_1 = require("../../models/db/Enums/BotPrefixes");
let ScrimEmbedService = class ScrimEmbedService {
    async getOptsFailedToDm() {
        return {
            title: "I was unable to send you a DM.",
            desc: "Usually, this means you have disabled DMs from mutual server members.\nUnfortunately, I cannot yet support users with DMs disabled in the scrim funnel.\nPlease enable DMs from mutual server members to play.\n\n`Discord Settings -> Privacy & Safety -> Allow direct messages from server members`"
        };
    }
    /**
     * SETUP STAGE METHODS
     */
    async getOptsSetup(scrim) {
        const desc = `
Set your queue preferences.
Press the corresponding reactions to toggle options.

Press ${Unicode_1.Unicode.CHECKMARK_GREEN} to complete. You will be asked for confirmation.
Press ${Unicode_1.Unicode.CANCEL} to cancel.
${Unicode_1.Unicode.ZERO_WIDTH_SPACE}`;
        const fields = [];
        // Three fields in a row, only for hosts
        if (scrim.authorCanHost) {
            fields.push(await this.getFieldCanHost());
            fields.push(await this.getFieldLeagues());
            fields.push({ inline: true });
        }
        // Three fields in a row, where the middle might be blank
        fields.push(await this.getFieldMode());
        if (scrim.scrimType === ScrimType_1.ScrimType.BEST_OF) {
            fields.push(await this.getFieldNumGames());
        }
        else {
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
                text: `Scrims must be set to\n${Unicode_1.Unicode.HANDS_MUSCLE} - Competitive\nto be hosted for a specific league.`,
                inline: true
            });
        }
        return {
            title: "MLE Scrim Setup",
            desc: desc,
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsSetupConfirm(scrim) {
        var _a;
        const opts = await this.getOptsSetup(scrim);
        (_a = opts.fields) === null || _a === void 0 ? void 0 : _a.push(await this.getFieldSetupConfirmation());
        return opts;
    }
    async getOptsSetupComplete(scrim) {
        return {
            title: "Setup complete.",
            desc: `This scrim is now waiting for players to join.\nSee the post in ${await this.scs.getScrimChannel(scrim.isCasual ? League_1.League.UNKNOWN : scrim.league)}.\n\nScrims sit open for 40 minutes between each player collection before timing out and cancelling.)\n\n**Ensure that the account you are playing on has been reported, replays will not be accepted if you do not. (You can use \`${BotPrefixes_1.BotPrefixes.EMILIO}addAccount\` to report a new one)**`,
            fields: [await this.getFieldCurrentOptions(scrim)],
            league: scrim.league
        };
    }
    async prepMessageSetup(scrim, message) {
        try {
            const leagueReacts = [
                Unicode_1.Unicode.LETTER_P,
                Unicode_1.Unicode.LETTER_M,
                Unicode_1.Unicode.LETTER_C,
                Unicode_1.Unicode.LETTER_A,
                Unicode_1.Unicode.LETTER_F
            ];
            const reactions = [...(await this.getSetupReactions(scrim))];
            if (scrim.authorCanHost) {
                reactions.push(...leagueReacts);
            }
            for (const reaction of reactions) {
                await message.react(reaction);
            }
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await this.ls.reportException(e, `${scrim.state} Error while preparing setup embed.`);
        }
        return;
    }
    async prepMessageSetupConfirm(message) {
        try {
            for (const reaction of await this.getEmbedConfirmationReactions()) {
                await message.react(reaction);
            }
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await this.ls.reportException(e, "Error while preparing setup confirmation embed.");
        }
        return;
    }
    async getSetupReactions(scrim) {
        const reactions = [
            `${Unicode_1.Unicode.CHECKMARK_GREEN}`,
            `${Unicode_1.Unicode.CANCEL}`,
            `${Unicode_1.Unicode.HANDS_HANDSHAKE}`,
            `${Unicode_1.Unicode.HANDS_MUSCLE}`,
            `${Unicode_1.Unicode.PERSON_TWO}`,
            `${Unicode_1.Unicode.PERSON_THREE}`,
            `${Unicode_1.Unicode.NUM_FIVE}`,
            `${Unicode_1.Unicode.NUM_SEVEN}`,
            `${Unicode_1.Unicode.LETTER_ABCD}`,
            `${Unicode_1.Unicode.ELEVATOR}`
        ];
        if (scrim.authorCanHost) {
            reactions.push(`${Unicode_1.Unicode.PERSON_SILHOUETTE}`);
        }
        return reactions;
    }
    async getEmbedConfirmationReactions() {
        return [`${Unicode_1.Unicode.CHECKMARK_BLUE}`];
    }
    async getFieldMode() {
        return {
            name: "Game Mode",
            text: `${Unicode_1.Unicode.PERSON_TWO} - Doubles\n${Unicode_1.Unicode.PERSON_THREE} - Standard`,
            inline: true
        };
    }
    async getFieldNumGames() {
        return {
            name: "Game Count",
            text: `${Unicode_1.Unicode.NUM_FIVE} - Best of 5\n${Unicode_1.Unicode.NUM_SEVEN} - Best of 7`,
            inline: true
        };
    }
    async getFieldScrimType() {
        const title = "Scrim Type";
        const text = [
            `${Unicode_1.Unicode.HANDS_HANDSHAKE} \`Casual     \` - No league restrictions, Elo, or eligibility.`,
            `${Unicode_1.Unicode.HANDS_MUSCLE} \`Competitive\` - Only your own league can play, impacts Elo.`,
            `${Unicode_1.Unicode.LETTER_ABCD} \`Round Robin\` - Play with different combos.`,
            `${Unicode_1.Unicode.ELEVATOR} \`Best Of    \` - Play a Best Of series, solo or with a team.`
        ];
        return {
            name: title,
            text: text.join("\n")
        };
    }
    async getFieldCanHost() {
        return {
            name: `${Unicode_1.Unicode.PERSON_SILHOUETTE} - Host a Scrim`,
            text: "Host this scrim without playing in it. Useful for try outs.",
            inline: true
        };
    }
    async getFieldLeagues() {
        const title = "League";
        const text = [
            `${Unicode_1.Unicode.LETTER_P} Premier`,
            `${Unicode_1.Unicode.LETTER_M} Master`,
            `${Unicode_1.Unicode.LETTER_C} Champion`,
            `${Unicode_1.Unicode.LETTER_A} Academy`,
            `${Unicode_1.Unicode.LETTER_F} Foundation`,
        ];
        return {
            name: title,
            text: text.join("\n"),
            inline: true
        };
    }
    async getFieldCurrentOptions(scrim, withLink = true) {
        var _a;
        const url = withLink
            ? ((_a = (await this.sis.getQueueMessage(scrim))) === null || _a === void 0 ? void 0 : _a.url)
            : undefined;
        const title = "Current Settings";
        // Check to see if Scrim message exists, if so then add link to it on already in a scrim message.
        // AsOf 3-28 Cannot not exist as deleting message cancels scrim.
        const text = `\`Mode    :\` **${(0, Mode_1.modeToString)(scrim.mode)}**
             \`Type    :\` **${(0, ScrimType_1.scrimTypeToString)(scrim.scrimType)}**
             \`Games   :\` **${await this.sis.getNumGamesString(scrim)}**
            ${url
            ? `\`Scrim   :\` **[Open Scrim Message](${url})**`
            : ""}           
            ${scrim.authorCanHost ? `\`Hosted  :\` **${scrim.isHostedByAuthor}**` : ""}
            ${scrim.isCasual
            ? `${Unicode_1.Unicode.HANDS_HANDSHAKE} **Casual**\n*No elo*\n*No eligibility*`
            : `${Unicode_1.Unicode.HANDS_MUSCLE} **Competitive**\n*Will affect elo*\n*Will affect eligibility*`}`;
        return {
            name: title,
            text: text,
            inline: true
        };
    }
    async getFieldPleaseNoteDms() {
        return {
            name: "Please Note",
            text: "Bots cannot remove DM reactions, so you must un-press then re-press buttons.",
            inline: true
        };
    }
    async getFieldSetupConfirmation() {
        return {
            name: "Are you sure?",
            text: `Press ${Unicode_1.Unicode.CHECKMARK_BLUE} to complete.\nPress ${Unicode_1.Unicode.CANCEL} to cancel.`
        };
    }
    /**
     * QUEUING STAGE METHODS
     */
    async getOptsQueuing(scrim) {
        const fields = [];
        fields.push(await this.getFieldQueuingOptions(scrim));
        fields.push({
            name: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
            text: scrim.scrimType === ScrimType_1.ScrimType.ROUND_ROBIN
                ? `Press ${Unicode_1.Unicode.CHECKMARK_GREEN} to join this scrim.\nPress ${Unicode_1.Unicode.CANCEL} to leave this scrim.`
                : `Press ${Unicode_1.Unicode.CHECKMARK_GREEN} to join this scrim.\nPress ${Unicode_1.Unicode.CHECKMARK_BLUE} to join with a team.\nPress ${Unicode_1.Unicode.CANCEL} to leave this scrim.`,
            inline: true
        });
        if (scrim.isHostedByAuthor) {
            const host = await this.sis.getHost(scrim);
            fields.push({
                name: "Host",
                text: `\`Name    :\` ${host.name}\n\`Team    :\` ${host.team.name}`
            });
        }
        if (await this.sis.isFull(scrim)) {
            fields.push({
                name: "Scrim is full!",
                text: "This will disappear when the scrim is underway."
            });
        }
        else {
            const casualText = scrim.isCasual
                ? "Casual scrim"
                : "Competitive scrim (eligibility and elo implications)";
            const joinableText = scrim.isCasual
                ? "Anyone can join"
                : `Only ${await this.brandingService.toProperCase(scrim.league)} League can join`;
            const replayText = scrim.isCasual
                ? "Replays not required"
                : "**Replays required!**";
            fields.push({
                name: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                text: [casualText, joinableText, replayText].join("\n")
            });
        }
        if (!scrim.isCasual && !(await this.sis.hasPcPlayer(scrim))) {
            fields.push({
                name: "This scrim requires a PC player.",
                text: "No PC players have joined yet, you won't be able to fill this scrim unless you have a PC account.",
                inline: true
            });
        }
        return {
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsQueuingWithTitle(scrim, title, desc) {
        return {
            title: title,
            desc: desc || undefined,
            fields: [await this.getFieldQueuingOptions(scrim)],
            league: scrim.league
        };
    }
    async getOptsQueuingConfirmPings(scrim) {
        var _a;
        return {
            desc: `You have been added to a scrim by <@${(_a = (await this.sis.getCollectPingsFrom(scrim))) === null || _a === void 0 ? void 0 : _a.discordId}>.\nPress ${Unicode_1.Unicode.CHECKMARK_GREEN} to confirm.\nPress ${Unicode_1.Unicode.CANCEL} to cancel.`,
            fields: [await this.getFieldQueuingOptions(scrim)],
            league: scrim.league
        };
    }
    async prepMessageQueuing(scrim, message) {
        for (const reaction of await this.getReactionsQueuing(scrim)) {
            await message.react(reaction);
        }
        return;
    }
    async prepMessageQueuingConfirmPings(message) {
        for (const reaction of await this.getReactionsQueuingConfirmPing()) {
            await message.react(reaction);
        }
        return;
    }
    async getReactionsQueuing(scrim) {
        if (scrim.scrimType === ScrimType_1.ScrimType.ROUND_ROBIN) {
            return [`${Unicode_1.Unicode.CHECKMARK_GREEN}`, `${Unicode_1.Unicode.CANCEL}`];
        }
        else {
            return [`${Unicode_1.Unicode.CHECKMARK_GREEN}`, `${Unicode_1.Unicode.CHECKMARK_BLUE}`, `${Unicode_1.Unicode.CANCEL}`];
        }
    }
    async getReactionsQueuingConfirmPing() {
        return [`${Unicode_1.Unicode.CHECKMARK_GREEN}`, `${Unicode_1.Unicode.CANCEL}`];
    }
    async getFieldQueuingOptions(scrim) {
        const text = `
\`Mode    :\` **${(0, Mode_1.modeToString)(scrim.mode)}**
\`Type    :\` **${(0, ScrimType_1.scrimTypeToString)(scrim.scrimType)}**
\`Games   :\` **${await this.sis.getNumGamesString(scrim)}**
\`Players :\` **${scrim.playerDiscordIds.length} / ${await this.sis.getNumSpots(scrim)}**`;
        return {
            name: "Settings",
            text: text,
            inline: true
        };
    }
    /**
     * PENDING STAGE METHODS
     */
    async getOptsPending(scrim) {
        const title = "Awaiting replays...";
        const fields = [
            await this.getFieldPendingPlayers(scrim)
        ];
        if (scrim.scrimType === ScrimType_1.ScrimType.ROUND_ROBIN) {
            fields.push(await this.getFieldGameOrder(scrim));
        }
        else {
            fields.push(await this.getFieldPendingTeamBlue(scrim));
            fields.push(await this.getFieldPendingTeamOrange(scrim));
        }
        fields.push(await this.getFieldCurrentOptions(scrim, false));
        return {
            title: title,
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsQueuePoppedInit(scrim) {
        const title = "Your queue has popped!";
        const desc = "You have 10 minutes to check in to this scrim.\n\n**Choosing to cancel, or failing to check in on time,** will result in a 12 hour scrim ban.\n\nOnce all players have checked in, you will all be DMed lobby info.";
        const fields = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));
        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsQueuePoppedConfirm(scrim) {
        const title = "You have checked into this scrim.";
        const desc = "You will receive lobby information once all players have checked in.";
        const fields = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));
        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsQueuePoppedCancel(scrim) {
        const title = "You have cancelled playing in this scrim.";
        const desc = "You will be unable to requeue for 24 hours.";
        const fields = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));
        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsQueuePoppedTimeOut(scrim) {
        const title = "You failed to check in to this scrim.";
        const desc = "You will be unable to requeue for 24 hours.";
        const fields = [];
        fields.push(await this.getFieldCurrentOptions(scrim, false));
        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsLobbyInfo(scrim, playerId) {
        const title = "Your queue is almost complete!";
        const desc = scrim.isCasual
            ? "This is a casual scrim, so we **do not** need replays, good luck have fun!"
            : "REMINDER: Always verbally ensure somebody is responsible for saving and uploading replays!\nTo submit replays, DM me with `!qr` to open a submission thread.";
        const fields = [];
        if (playerId === scrim.hostDiscordId) {
            fields.push({
                name: "You are the scrim creator, so you must create the lobby.",
                text: "Feel free to contact the members of this scrim once you have created the lobby."
            });
        }
        else {
            fields.push({
                name: "The scrim creator is making the lobby now.",
                text: "You should be able to join shortly."
            });
        }
        const player = await this.playerService.getPlayerByDiscordId(playerId, ["accounts"]);
        if (player.accounts.getItems().find(a => a.platform === Platform_1.Platform.STEAM || a.platform === Platform_1.Platform.EPIC)) {
            fields.push({
                name: "You have a PC account, please save replays!",
                text: "Remember to always verbally ensure somebody is going to save and upload replays!"
            });
        }
        fields.push(await this.getFieldPendingPlayers(scrim));
        if (scrim.scrimType === ScrimType_1.ScrimType.ROUND_ROBIN) {
            fields.push(await this.getFieldGameOrder(scrim));
        }
        else {
            fields.push(await this.getFieldPendingTeamBlue(scrim));
            fields.push(await this.getFieldPendingTeamOrange(scrim));
        }
        fields.push(await this.getFieldCurrentOptions(scrim, false));
        fields.push({
            name: "Lobby Information",
            text: `\`Name:\` **${scrim.lobbyName || "NOT_SET"}**\n\`Pass:\` **${scrim.lobbyPass || "NOT_SET"}**`,
            inline: true
        });
        return {
            title: title,
            desc: desc,
            fields: fields,
            league: scrim.league
        };
    }
    async getOptsPendingReplayConfirm(scrim) {
        const replays = await this.sis.getSeriesReplays(scrim);
        const playerRecords = await this.sis.getPlayerRecords(scrim);
        return {
            title: "Scrim Verification",
            desc: "Please ensure everything appears correct.",
            fields: [{
                    name: "Game Results",
                    text: `${replays.map(e => {
                        if (!e.teamStatsArray) {
                            throw new Error("Expected teamStats Array not found!");
                        }
                        return `${e.winningColor === Color_1.Color.BLUE ? "`BLU`" : "`ORG`"} ${e.teamStatsArray.map(t => t.goals).sort((a, b) => b - a).join("-")} (${e.duration}s${e.overtime ? ` OT: ${e.overtimeSeconds}` : ""})`;
                    }).join("\n")}`
                }, {
                    name: "Player Results",
                    text: `${playerRecords.map(e => `\`(${e.wins}-${e.losses}) ${e.mvpr()}\` ${e.player.name}`).join("\n")}`
                }],
            league: scrim.league
        };
    }
    async prepMessagePendingReplayConfirm(message) {
        for (const reaction of await this.getReactionsPendingReplayConfirm()) {
            await message.react(reaction);
        }
        return;
    }
    async getOptsSavingReplays(scrim) {
        return {
            title: "Attempting to save your scrim...",
            desc: "I am now attempting to save your scrim internally. This process may take upwards of a few minutes, thank you for your patience.\nIf more than 5 minutes pass in this state, please contact a developer.",
            league: scrim.league
        };
    }
    async getReactionsPendingReplayConfirm() {
        return [`${Unicode_1.Unicode.CHECKMARK_GREEN}`, `${Unicode_1.Unicode.CANCEL}`];
    }
    async getFieldPendingPlayers(scrim) {
        return {
            name: "Players",
            text: (await this.sis.getPlayers(scrim)).map(p => p.name).sort().join("\n") || "No players",
            inline: true
        };
    }
    async getFieldGameOrder(scrim) {
        return {
            name: "Game Order",
            text: `${scrim.gameOrder.map((game, i) => `\`G${i + 1}:\` ${game.map(team => team.map(player => `<@${player}>`).join(" ")).join("\n`vs:`")}`).join("\n\n")}` || "No games"
        };
    }
    async getFieldPendingTeamBlue(scrim) {
        return {
            name: "Blue Team",
            text: (await this.sis.getTeamBlue(scrim)).map(p => `<@${p.discordId}>`).sort().join("\n") || "No players",
            inline: true
        };
    }
    async getFieldPendingTeamOrange(scrim) {
        return {
            name: "Orange Team",
            text: (await this.sis.getTeamOrange(scrim)).map(p => `<@${p.discordId}>`).sort().join("\n") || "No players",
            inline: true
        };
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "seasonService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "sis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "sms", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimChannelService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "scs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "des", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "dhs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], ScrimEmbedService.prototype, "playerService", void 0);
ScrimEmbedService = __decorate([
    (0, inversify_1.injectable)()
], ScrimEmbedService);
exports.ScrimEmbedService = ScrimEmbedService;
