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
exports.DiscordHelperService = void 0;
const discord_1 = require("@typeit/discord");
const discord_js_1 = require("discord.js");
const inversify_1 = require("inversify");
const CollectorHelpers_1 = require("../../bot/helpers/CollectorHelpers");
const Role_1 = require("../../models/db/Enums/Role");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const Player_type_1 = require("../../models/db/Player/Player.type");
const types_1 = require("../types");
const KnownServers_1 = require("../../models/internal/KnownServers");
const FranchiseStaff_1 = require("../../models/db/Enums/FranchiseStaff");
const Emojis_1 = require("../../models/db/Enums/Emojis");
let DiscordHelperService = class DiscordHelperService {
    async resolvePlayerId(playerIdentifier) {
        var _a;
        if (playerIdentifier.length === 5) {
            // MLEID
            return this.playerService.getPlayerByMLEID(Number.parseInt(playerIdentifier), false);
        }
        else if (playerIdentifier.startsWith("<@")) {
            // DiscordID
            const discordId = ((_a = playerIdentifier.match(/([\d]+)/)) !== null && _a !== void 0 ? _a : [])[0];
            if (!discordId) {
                throw new Error("Invalid Player Identifier!");
            }
            return this.playerService.getPlayerByDiscordId(discordId);
        }
        else {
            throw new Error("Invalid Player Identifier!");
        }
    }
    async resolveSlot(data) {
        if (typeof data === "string") {
            data = data.toLowerCase();
        }
        switch (data) {
            case 0:
            case "none":
                return Role_1.Role.NONE;
            case 1:
            case "a":
            case "playera":
            case Role_1.Role.PlayerA:
                return Role_1.Role.PlayerA;
            case 2:
            case "b":
            case "playerb":
            case Role_1.Role.PlayerB:
                return Role_1.Role.PlayerB;
            case 3:
            case "c":
            case "playerc":
            case Role_1.Role.PlayerC:
                return Role_1.Role.PlayerC;
            case 4:
            case "d":
            case "playerd":
            case Role_1.Role.PlayerD:
                return Role_1.Role.PlayerD;
            case 5:
            case "e":
            case "playere":
            case Role_1.Role.PlayerE:
                return Role_1.Role.PlayerE;
            case 6:
            case "f":
            case "playerf":
            case Role_1.Role.PlayerF:
                return Role_1.Role.PlayerF;
            case 7:
            case "g":
            case "playerg":
            case Role_1.Role.PlayerG:
                return Role_1.Role.PlayerG;
            case 8:
            case "h":
            case "playerh":
            case Role_1.Role.PlayerH:
                return Role_1.Role.PlayerH;
        }
    }
    async getTeamRole(team) {
        let server = await this.contextService.get("discord:CommandGuild");
        if (!server || !(server instanceof discord_js_1.Guild))
            server = await this.getMainServer();
        const serverRoles = server.roles.cache;
        if (!serverRoles)
            throw new Error(`No roles found in server with id=${server.id}`);
        const role = serverRoles.find(role => role.name === team.name);
        if (!role)
            throw new Error(`Couldn't find role for team with name=${team.name} role in server with id=${server.id}`);
        return role;
    }
    async getFranchiseStaffRole(franchiseStaff) {
        const server = await this.getMainServer();
        const serverRoles = server.roles.cache;
        if (!serverRoles)
            throw new Error(`No roles found in server with id=${server.id}`);
        const role = serverRoles.find(role => role.name.toLowerCase() === (0, FranchiseStaff_1.positionToString)(franchiseStaff).toLowerCase());
        if (!role)
            throw new Error(`Couldn't find role for team with name=${(0, FranchiseStaff_1.positionToString)(franchiseStaff)} role in server with id=${server.id}`);
        return role;
    }
    async sendMessage(target, msg) {
        return typeof msg === "string" || msg instanceof discord_js_1.MessageEmbed
            ? target.send(msg)
            : target.send(msg.content, { embed: msg.embed });
    }
    async safeDm(user, msg, fallback) {
        try {
            return {
                success: true,
                user: user,
                message: await this.sendMessage(user, msg)
            };
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await this.ls.reportException(e, `Failed to send DM to ${user.tag}`);
            if (fallback) {
                try {
                    return {
                        success: false,
                        user: user,
                        message: await this.sendMessage(fallback.channel, fallback.message)
                    };
                }
                catch (e) {
                    if (!(e instanceof Error))
                        throw e;
                    await this.ls.reportException(e, `Failed to utilize ${fallback.channel} as fallback for DMing ${user.tag}`);
                    return {
                        success: false,
                        user: user
                    };
                }
            }
            else {
                return {
                    success: false,
                    user: user
                };
            }
        }
    }
    async getQuickConfirmation(target, opts) {
        let user;
        if (target instanceof discord_js_1.User) {
            user = target;
        }
        else if (target instanceof Player_type_1.Player) {
            user = await this.discordClient.users.fetch(target.discordId);
        }
        else {
            throw new Error("Incorrect type of arg provided to QuickConfirmation");
        }
        if (!user) {
            throw new Error("Failed to find User for QuickConfirmation");
        }
        const safeDmResponse = await this.safeDm(user, opts.init.message);
        if (!safeDmResponse.success || !safeDmResponse.message) {
            throw new Error(`Could not send safeDm to <@${user.id}>.`);
        }
        const confirmationMessage = safeDmResponse.message;
        confirmationMessage.react(Unicode_1.Unicode.CHECKMARK_GREEN)
            .then(() => {
            confirmationMessage.react(Unicode_1.Unicode.CANCEL);
        });
        if (opts.init.callback) {
            try {
                await opts.init.callback();
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "An error occurred while running a callback during a quick confirmation.");
                confirmationMessage.edit(opts.onCancel.message);
                return false;
            }
        }
        let isConfirmed = false;
        const confirmationCollector = new CollectorHelpers_1.MultiMessageCollectorHelper(confirmationMessage);
        const confirmationFunc = async (reaction) => {
            if ([Unicode_1.Unicode.CHECKMARK_GREEN.toString(), Unicode_1.Unicode.CANCEL.toString()].includes(reaction.emoji.name)) {
                reaction.message.react(Emojis_1.Emojis.LOADING);
            }
            switch (reaction.emoji.name) {
                case Unicode_1.Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
                case Unicode_1.Unicode.CANCEL:
                    if (opts.onCancel.callback) {
                        if (opts.onCancel.loadingMessage) {
                            await confirmationMessage.edit(opts.onCancel.loadingMessage);
                        }
                        try {
                            await opts.onCancel.callback();
                        }
                        catch (e) {
                            if (!(e instanceof Error))
                                throw e;
                            await this.ls.reportException(e, "An error occurred while running a callback during a quick confirmation.");
                            // no edit of message here because we're failing anyway
                        }
                    }
                    confirmationMessage.edit(opts.onCancel.message);
                    return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                default:
                    return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
            }
        };
        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorHelpers_1.CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: opts.timeout || 30 * 1000,
            filter: (msg, u) => u.id === user.id
        }, {
            resetTimerOnWait: true
        });
        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                if (opts.onConfirm.callback) {
                    if (opts.onConfirm.loadingMessage) {
                        await confirmationMessage.edit(opts.onConfirm.loadingMessage);
                    }
                    try {
                        await opts.onConfirm.callback();
                    }
                    catch (e) {
                        if (!(e instanceof Error))
                            throw e;
                        await this.ls.reportException(e, "An error occurred while running a callback during a quick confirmation.");
                        confirmationMessage.edit(opts.onCancel.message);
                        return false;
                    }
                }
                confirmationMessage.edit(opts.onConfirm.message);
            }
            else {
                if (opts.onTimeOut.callback) {
                    if (opts.onTimeOut.loadingMessage) {
                        await confirmationMessage.edit(opts.onTimeOut.loadingMessage);
                    }
                    try {
                        await opts.onTimeOut.callback();
                    }
                    catch (e) {
                        if (!(e instanceof Error))
                            throw e;
                        await this.ls.reportException(e, "An error occurred while running a callback during a quick confirmation.");
                        confirmationMessage.edit(opts.onCancel.message);
                        return false;
                    }
                }
                confirmationMessage.edit(opts.onTimeOut.message);
            }
        });
        await confirmationCollector.start();
        return isConfirmed;
    }
    async getMainServer() {
        const allServers = this.discordClient.guilds.cache.map(g => g.id);
        // TODO: Make this a function
        if (allServers.includes(KnownServers_1.KnownServers.MLE_MAIN)) {
            return await this.discordClient.guilds.fetch(KnownServers_1.KnownServers.MLE_MAIN);
        }
        else if (allServers.includes(KnownServers_1.KnownServers.MLE_BETA)) {
            return await this.discordClient.guilds.fetch(KnownServers_1.KnownServers.MLE_BETA);
        }
        else if (allServers.includes(KnownServers_1.KnownServers.MLE_DEV)) {
            return this.discordClient.guilds.fetch(KnownServers_1.KnownServers.MLE_DEV);
        }
        throw new Error("Did not find any expected servers!");
    }
    getCommaArgs(command) {
        let arr = command.content.split(" ");
        // remove the command itself
        arr.shift();
        // reform the content and split it again by commas instead
        arr = arr
            .join(" ")
            .split(",")
            .map(e => e.trim())
            .filter(e => e.length);
        console.log(arr);
        return Promise.resolve(arr);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], DiscordHelperService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], DiscordHelperService.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], DiscordHelperService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], DiscordHelperService.prototype, "teamService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], DiscordHelperService.prototype, "des", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], DiscordHelperService.prototype, "contextService", void 0);
DiscordHelperService = __decorate([
    (0, inversify_1.injectable)()
], DiscordHelperService);
exports.DiscordHelperService = DiscordHelperService;
