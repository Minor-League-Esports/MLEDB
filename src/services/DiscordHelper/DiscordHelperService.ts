import {Client, CommandMessage} from "@typeit/discord";
import {
    User,
    Message,
    TextChannel,
    MessageEmbed,
    MessageOptions,
    MessageReaction,
    Guild,
    Role
} from "discord.js";
import {inject, injectable} from "inversify";
import {MultiMessageCollectorHelper, CollectorHelperFunctionOutput, CollectorHelperExitStatus, CollectorType} from "../../bot/helpers/CollectorHelpers";
import {Role as Slot} from "../../models/db/Enums/Role";
import {Unicode} from "../../models/db/Enums/Unicode";
import {Player} from "../../models/db/Player/Player.type";
import {IDiscordEmbedService} from "../DiscordEmbedService/DiscordEmbedService";
import {ILogService} from "../Log/LogService";
import {IPlayerService} from "../Player/PlayerService";
import {ITeamService} from "../Team/TeamService";
import {TYPES} from "../types";
import {KnownServers} from "../../models/internal/KnownServers";
import { Team } from "../../models/db/Team/Team.type";
import { FranchiseStaff, positionToString } from "../../models/db/Enums/FranchiseStaff";
import { IContextService } from "../Context/ContextService";
import {Emojis} from "../../models/db/Enums/Emojis";

export type SafeDmResolvable = string | MessageEmbed | MessageOptions;

export type SlotResolvable = Slot | string | number;

export interface IDiscordHelperService {
    resolvePlayerId(playerIdentifier: string): Promise<Player>;

    resolveSlot(data: SlotResolvable): Promise<Slot | undefined>;

    getTeamRole(team: Team): Promise<Role>;

    getFranchiseStaffRole(franchiseStaff: FranchiseStaff, server?: Guild): Promise<Role>;

    /**
     * Attempt to send a message to a discord user.
     * If it fails, attempt to send the provided fallback message to the provided fallback channel.
     * Useful for catching users who have bot DMs disabled.
     */
    safeDm(user: User, msg: SafeDmResolvable, fallback?: SafeDmFallbackOpts): Promise<SafeDmResponse>;

    /**
     * Because the bot operates in a number of places, we need to identify which is the "main" one
     *  This works via a tier list right now, if the current identity is in MLE Main, use that, if Beta, use that
     *      else use the dev server.
     */
    getMainServer(): Promise<Guild>;

    /**
     * Get an array of all available auxillary servers. This does not include the Dev server and Beta server.
     */
    getAuxillaryServers(): Promise<Array<Guild>>;

    /**
     * Get confirmation of something from a user, via DMs, with optional callbacks on each possible outcome.
     */
    getQuickConfirmation(target: User | Player, opts: QuickConfirmationOpts): Promise<boolean>;

    /**
     * Get args from a command split by commas instead of spaces.
     */
    getCommaArgs(command: CommandMessage): Promise<Array<string>>;
}

@injectable()
export class DiscordHelperService implements IDiscordHelperService {
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.TeamService) teamService: ITeamService;
    @inject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @inject(TYPES.ContextService) contextService: IContextService;

    async resolvePlayerId(playerIdentifier: string): Promise<Player>{
        if(playerIdentifier.length === 5) {
            // MLEID
            return this.playerService.getPlayerByMLEID(Number.parseInt(playerIdentifier), false);
        } else if (playerIdentifier.startsWith("<@")) {
            // DiscordID
            const discordId = (playerIdentifier.match(/([\d]+)/) ?? [])[0];
            if(!discordId) {
                throw new Error("Invalid Player Identifier!");
            }
            return this.playerService.getPlayerByDiscordId(discordId);
        } else if (playerIdentifier.startsWith("id_")) {
            return this.playerService.getPlayerByDiscordId(playerIdentifier.substr(3));
        } else {
            throw new Error("Invalid Player Identifier!");
        }
    }

    async resolveSlot(data: SlotResolvable): Promise<Slot | undefined> {
        if (typeof data === "string") {
            data = data.toLowerCase();
        }
        switch (data) {
            case 0:
            case "none":
                return Slot.NONE;
            
            case 1:
            case "a":
            case "playera":
            case Slot.PlayerA:
                return Slot.PlayerA;

            case 2:
            case "b":
            case "playerb":
            case Slot.PlayerB:
                return Slot.PlayerB;

            case 3:
            case "c":
            case "playerc":
            case Slot.PlayerC:
                return Slot.PlayerC;

            case 4:
            case "d":
            case "playerd":
            case Slot.PlayerD:
                return Slot.PlayerD;

            case 5:
            case "e":
            case "playere":
            case Slot.PlayerE:
                return Slot.PlayerE;

            case 6:
            case "f":
            case "playerf":
            case Slot.PlayerF:
                return Slot.PlayerF;

            case 7:
            case "g":
            case "playerg":
            case Slot.PlayerG:
                return Slot.PlayerG;

            case 8:
            case "h":
            case "playerh":
            case Slot.PlayerH:
                return Slot.PlayerH;
        }
    }

    async getTeamRole(team: Team): Promise<Role> {
        let server: Guild = await this.contextService.get("discord:CommandGuild");
        if (!server || !(server instanceof Guild)) server = await this.getMainServer();

        const serverRoles = server.roles.cache;
        if (!serverRoles) throw new Error(`No roles found in server with id=${server.id}`);
        const role = serverRoles.find(role => role.name === team.name);
        if (!role) throw new Error(`Couldn't find role for team with name=${team.name} role in server with id=${server.id}`);

        return role;
    }

    async getFranchiseStaffRole(franchiseStaff: FranchiseStaff, server?: Guild): Promise<Role>{
        if(server === undefined){
            server = await this.getMainServer();
        }

        const serverRoles = server.roles.cache;
        if (!serverRoles) throw new Error(`No roles found in server with id=${server.id}`);
        const role = serverRoles.find(role => role.name.toLowerCase() === positionToString(franchiseStaff).toLowerCase());
        if (!role) throw new Error(`Couldn't find role for team with name=${positionToString(franchiseStaff)} role in server with id=${server.id}`);

        return role;
    }

    private async sendMessage(target: User | TextChannel, msg: SafeDmResolvable): Promise<Message> {
        return typeof msg === "string" || msg instanceof MessageEmbed
            ? target.send(msg)
            : target.send(msg.content, {embed: msg.embed});
    }

    async safeDm(user: User, msg: SafeDmResolvable, fallback?: SafeDmFallbackOpts): Promise<SafeDmResponse> {
        try {
            return {
                success: true,
                user: user,
                message: await this.sendMessage(user, msg)
            };
        }
        catch (e) {
            if (!(e instanceof Error)) throw e;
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
                    if (!(e instanceof Error)) throw e;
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

    async getQuickConfirmation(target: User | Player, opts: QuickConfirmationOpts): Promise<boolean> {
        let user: User;
        if (target instanceof User) {
            user = target;
        }
        else if (target instanceof Player) {
            user = await this.discordClient.users.fetch(target.discordId);
        }
        else {
            throw new Error("Incorrect type of arg provided to QuickConfirmation");
        }

        if (!user) {
            throw new Error("Failed to find User for QuickConfirmation");
        }

        const safeDmResponse = await this.safeDm(
            user,
            opts.init.message
        );
        if (!safeDmResponse.success || !safeDmResponse.message) {
            throw new Error(`Could not send safeDm to <@${user.id}>.`);
        }
        const confirmationMessage = safeDmResponse.message;
        confirmationMessage.react(Unicode.CHECKMARK_GREEN)
            .then(() => {
                confirmationMessage.react(Unicode.CANCEL);
            });

        if (opts.init.callback) {
            try {
                await opts.init.callback();
            } catch (e) {
                if (!(e instanceof Error)) throw e;
                await this.ls.reportException(e, "An error occurred while running a callback during a quick confirmation.");
                confirmationMessage.edit(opts.onCancel.message);
                return false;
            }
        }

        let isConfirmed = false;
        const confirmationCollector = new MultiMessageCollectorHelper(confirmationMessage);
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            if ([Unicode.CHECKMARK_GREEN.toString(),Unicode.CANCEL.toString()].includes(reaction.emoji.name)){
                reaction.message.react(Emojis.LOADING);
            }
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.CANCEL:
                    if (opts.onCancel.callback) {
                        if(opts.onCancel.loadingMessage){
                            await confirmationMessage.edit(opts.onCancel.loadingMessage);
                        }
                        try {
                            await opts.onCancel.callback();
                        } catch (e) {
                            if (!(e instanceof Error)) throw e;
                            await this.ls.reportException(e, "An error occurred while running a callback during a quick confirmation.");
                            // no edit of message here because we're failing anyway
                        }
                    }
                    confirmationMessage.edit(opts.onCancel.message);
                    return [CollectorHelperExitStatus.DIE];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };

        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: opts.timeout || 30 * 1000,
            filter: (msg, u) => u.id === user.id
        }, {
            resetTimerOnWait: true
        });

        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                if (opts.onConfirm.callback) {
                    if(opts.onConfirm.loadingMessage){
                        await confirmationMessage.edit(opts.onConfirm.loadingMessage);
                    }
                    try {
                        await opts.onConfirm.callback();
                    } catch (e) {
                        if (!(e instanceof Error)) throw e;
                        await this.ls.reportException(e, "An error occurred while running a callback during a quick confirmation.");
                        confirmationMessage.edit(opts.onCancel.message);
                        return false;
                    }
                }
                confirmationMessage.edit(opts.onConfirm.message);
            } else {
                if (opts.onTimeOut.callback) {
                    if(opts.onTimeOut.loadingMessage){
                        await confirmationMessage.edit(opts.onTimeOut.loadingMessage);
                    }
                    try {
                        await opts.onTimeOut.callback();
                    } catch (e) {
                        if (!(e instanceof Error)) throw e;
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

    async getMainServer(): Promise<Guild> {
        const allServers = this.discordClient.guilds.cache.map(g => g.id);
        // TODO: Make this a function
        if(allServers.includes(KnownServers.MLE_MAIN)) {
            return await this.discordClient.guilds.fetch(KnownServers.MLE_MAIN);
        } else if (allServers.includes(KnownServers.MLE_BETA)) {
            return await this.discordClient.guilds.fetch(KnownServers.MLE_BETA);
        } else if (allServers.includes(KnownServers.MLE_DEV)) {
            return this.discordClient.guilds.fetch(KnownServers.MLE_DEV);
        }
        throw new Error("Did not find any expected servers!");
    }

    async getAuxillaryServers(): Promise<Array<Guild>>{
        const allServers = this.discordClient.guilds.cache.map(g => g.id);
        let auxillaryServerIDs : Array<KnownServers>;
        if(allServers.includes(KnownServers.MLE_MAIN)) {
            auxillaryServerIDs = [KnownServers.MLE_LO, KnownServers.MLE_TRYOUT, KnownServers.MLE_COMBINE];
        }
        else{
            auxillaryServerIDs = [KnownServers.MLE_DEV_AUX];
        }

        const retVal: Array<Guild> = [];
        // We must store this in a variable to use it in the forEach.

        auxillaryServerIDs.forEach(async(serverID: string) =>   {
            if(allServers.includes(serverID)){
                retVal.push( await this.discordClient.guilds.fetch(serverID));
            }
        });

        return retVal;

    }

    getCommaArgs(command: CommandMessage): Promise<Array<string>> {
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
}

export interface SafeDmFallbackOpts {
    channel: TextChannel;
    message: SafeDmResolvable;
}

export interface SafeDmResponse {
    success: boolean;
    user: User;
    message?: Message;
}

export interface QuickConfirmationStep {
    message: SafeDmResolvable;

    loadingMessage?: SafeDmResolvable;

    /**
     * Await this function in a try...catch.
     * If it throws an error, edit the message to onCancel and return false.
     */
    callback?: CallableFunction;
}

export interface QuickConfirmationOpts {
    /**
     * Defaults to 30 seconds.
     */
    timeout?: number;

    /**
     * Send this message, then edit it on confirmation, cancellation, or time out. 
     */
    init: QuickConfirmationStep;

    /**
     * If confirmed, update the init message to this.
     */
    onConfirm: QuickConfirmationStep;

    /**
     * If cancelled, update the init message to this.
     */
    onCancel: QuickConfirmationStep;

    /**
     * If timed out, update the init message to this.
     */
    onTimeOut: QuickConfirmationStep;

    reactOnConfirm?: boolean;
}
