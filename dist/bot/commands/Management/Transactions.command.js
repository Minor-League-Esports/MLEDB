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
exports.TransactionsCommand = void 0;
const discord_1 = require("@typeit/discord");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const BotPrefixes_1 = require("../../../models/db/Enums/BotPrefixes");
const FranchiseStaff_1 = require("../../../models/db/Enums/FranchiseStaff");
const Role_1 = require("../../../models/db/Enums/Role");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const MLECommand_1 = require("../../helpers/MLECommand");
const core_1 = require("@mikro-orm/core");
class TransactionsCommand {
    constructor() {
        this.getOfferString = async (offer) => {
            const player = await this.ps.getPlayerById(offer.signee);
            return `\`CODE: ${offer.id.toString().padStart(5)}\` **${player.team.name} ${player.name}** to **${offer.team} ${offer.position ? `${(0, FranchiseStaff_1.positionToStringAbbr)(offer.position).toUpperCase()}` : "Player"}**\n--> *made at ${new Date(offer.timestamp).toLocaleString()}*`;
        };
    }
    async seeOffers(command) {
        const offers = await this.transactionService.getAllOffers();
        await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Here is a list of all open offers.", `${(await Promise.all(offers.map(this.getOfferString))).join("\n\n")}`));
    }
    async clearOffers(command) {
        const offers = await this.transactionService.clearAllOffers();
        await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("The following open offers have been manually purged.", `${(await Promise.all(offers.map(this.getOfferString))).join("\n\n")}`));
    }
    async assign(command) {
        /*
        As LO set somebody to the specified position.
        This is a powerful command because LO knows what they're doing panDerp
        */
        var _a;
        // set the LO flag in the current namespace
        await this.cs.set("isLO", true);
        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You may only ping one player per command usage."));
        }
        // Parse all the needed args using helper functions
        const [author, team, position, appointee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.resolveTeam(command.args["team"], ["players", "captains"]),
            this.fss.resolvePosition(command.args["position"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Assignment Failed", "You are not a player. How did you become LO?"));
            return;
        }
        if (!team) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Assignment Failed", "I couldn't figure out the team you specified."));
            return;
        }
        if (!position) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Assignment Failed", "I couldn't figure out which position you're trying to assign."));
            return;
        }
        if (!appointee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Assignment Failed", "I couldn't figure out who you're trying to assign."));
            return;
        }
        // Get verifications, to be displayed to the user before they possibly bypass them.
        const errors = await this.transactionService.verifyAppointPlayer(author, appointee, team, position);
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Assignment Offer", `Please confirm you wish to assign <@${appointee.discordId}> a ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} position on the ${team.name}, or cancel if you don't.\n\n**Upon verification, the following errors occurred. By confirming this transaction, you will bypass them.**\n\n${errors.join("\n")}`);
        const timedOutEmbed = await this.des.getGenericEmbed("Assignment Offer Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Assignment Offer Cancelled", `Your assignment of <@${appointee.discordId}> to ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} of the ${team.name} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Assignment Confirmed", `<@${appointee.discordId}> is now ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} of the ${team.name}.`);
        await this.dhs.getQuickConfirmation(command.author, {
            init: { message: confirmationEmbed },
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    const offer = await this.transactionService.makeOffer(author, appointee, team, position);
                    // immediately clear the offer because this is the LO command
                    await this.transactionService.clearOffer(appointee, offer.id);
                    await this.transactionService.appointPlayer(appointee, team, position);
                    await this.dmSigneeAccepted(offer, appointee);
                    await this.dmPlayerUpdated(command, appointee);
                }
            },
            onCancel: { message: cancelledEmbed },
            onTimeOut: { message: timedOutEmbed }
        });
    }
    async remove(command) {
        /*
        As LO set somebody to the specified position.
        This is a powerful command because LO knows what they're doing panDerp
        */
        var _a;
        // set the LO flag in the current namespace
        await this.cs.set("isLO", true);
        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You may only ping one player per command usage."));
        }
        // Parse all the needed args using helper functions
        const [author, team, position, removee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.resolveTeam(command.args["team"], ["players", "captains"]),
            this.fss.resolvePosition(command.args["position"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Removal Failed", "You are not a player. How did you become LO?"));
            return;
        }
        if (!team) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Removal Failed", "I couldn't figure out the team you specified."));
            return;
        }
        if (!position) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Removal Failed", "I couldn't figure out which position you're trying to remove."));
            return;
        }
        if (!removee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Removal Failed", "I couldn't figure out who you're trying to remove."));
            return;
        }
        // Get verifications, to be displayed to the user before they possibly bypass them.
        const errors = await this.transactionService.verifyDismissPlayer(author, removee, team);
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Removal", `Please confirm you wish to remove <@${removee.discordId}> from a ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} position on the ${team.name}, or cancel if you don't.\n\n**Upon verification, the following errors occurred. By confirming this transaction, you will bypass them.**\n\n${errors.join("\n")}`);
        const timedOutEmbed = await this.des.getGenericEmbed("Removal Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Removal Cancelled", `Your removal of <@${removee.discordId}> from a ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} position on the ${team.name} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Removal Confirmed", `<@${removee.discordId}> has been removed from a ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} position on the ${team.name}.`);
        await this.dhs.getQuickConfirmation(command.author, {
            init: { message: confirmationEmbed },
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    await this.transactionService.dismissPlayer(removee, position);
                }
            },
            onCancel: { message: cancelledEmbed },
            onTimeOut: { message: timedOutEmbed }
        });
    }
    async sign(command) {
        /*
        As LO set somebody to the specified roster slot.
        This is a powerful command because LO knows what they're doing panDerp
        */
        var _a;
        // set LO flag in request context
        await this.cs.set("isLO", true);
        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You may only ping one player per command usage."));
        }
        // Parse all the needed args using helper functions
        const [author, team, slot, signee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.resolveTeam(command.args["team"], ["players", "captains"]),
            this.dhs.resolveSlot(command.args["slot"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Signing Failed", "You are not a player. How did you become LO?"));
            return;
        }
        if (!team) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Signing Failed", "I couldn't figure out the team you specified."));
            return;
        }
        if (!slot) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Signing Failed", "I couldn't figure out which position you're trying to sign."));
            return;
        }
        if (!signee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Signing Failed", "I couldn't figure out who you're trying to sign."));
            return;
        }
        // Get verifications, to be displayed to the user before they possibly bypass them.
        const errors = await this.transactionService.verifySignPlayer(signee, team, slot);
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Signing", `Please confirm you wish to sign <@${signee.discordId}> to the ${team.name} as ${slot}, or cancel if you don't.\n\n**Upon verification, the following errors occurred. By confirming this transaction, you will bypass them.**\n\n${errors.join("\n")}`);
        const timedOutEmbed = await this.des.getGenericEmbed("Signing Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Signing Cancelled", `Your assignment of <@${signee.discordId}> to the ${team.name} as ${slot} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Signing Confirmed", `<@${signee.discordId}> is now ${slot} on the ${team.name}.`);
        await this.dhs.getQuickConfirmation(command.author, {
            init: { message: confirmationEmbed },
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    const offer = await this.transactionService.makeOffer(author, signee, team);
                    // immediately clear the offer because this is the LO command
                    await this.transactionService.clearOffer(signee, offer.id);
                    await this.transactionService.signPlayer(signee, team, slot);
                    await this.dmSigneeAccepted(offer, signee);
                    await this.dmPlayerUpdated(command, signee);
                }
            },
            onCancel: { message: cancelledEmbed },
            onTimeOut: { message: timedOutEmbed }
        });
    }
    async appoint(command) {
        /*
        Appoint somebody to a franchise position that is lower than your own.
        */
        var _a;
        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You may only ping one player per command usage."));
        }
        // Parse all the needed args using helper functions
        const [author, team, appointee, position] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"]),
            this.fss.resolvePosition(command.args["position"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Appointment Failed", "You are not a player. How did you become staff?."));
            return;
        }
        if (!position) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out which position you're trying to appoint."));
            return;
        }
        if (!appointee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out who you mentioned."));
            return;
        }
        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifyAppointPlayer(author, appointee, team, position);
        if (errors.length) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Appointment Failed", `You cannot appoint a player the provided position for the following reasons.\n\n${errors.join("\n")}`));
            return;
        }
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Appointment Offer", `Please confirm you wish to offer <@${appointee.discordId}> a ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} position, or cancel if you don't.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Appointment Offer Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Appointment Offer Cancelled", `Your ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} offer to <@${appointee.discordId}> has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Appointment Offer Received", `<@${appointee.discordId}> has received your ${(0, FranchiseStaff_1.positionToStringAbbr)(position).toUpperCase()} offer.`);
        await this.dhs.getQuickConfirmation(command.author, {
            init: { message: confirmationEmbed },
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    const offer = await this.transactionService.makeOffer(author, appointee, team, position);
                    // If they're already on the team, just do the thing and clear the offer
                    if (team.name === appointee.team.name) {
                        await this.transactionService.clearOffer(appointee, offer.id);
                        await this.transactionService.appointPlayer(appointee, team, position);
                        await this.dmSigneeAccepted(offer, appointee);
                    }
                    // Otherwise we need to confirm
                    else {
                        await this.dmOfferReceived(offer, appointee);
                    }
                }
            },
            onCancel: { message: cancelledEmbed },
            onTimeOut: { message: timedOutEmbed }
        });
    }
    async dismiss(command) {
        /*
        Appoint somebody to a franchise position that is lower than your own.
        */
        var _a;
        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You may only ping one player per command usage."));
        }
        // Parse all the needed args using helper functions
        const [author, position, team, dismissee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.fss.resolvePosition(command.args["position"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Dismissal Failed", "You are not a player. How did you become staff?."));
            return;
        }
        if (!position) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Dismissal Failed", "I couldn't figure out which position you're trying to dismiss."));
            return;
        }
        if (!dismissee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Dismissal Failed", "I couldn't figure out who you're trying to dismiss."));
            return;
        }
        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifyDismissPlayer(author, dismissee, team);
        if (errors.length) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Dismissal Failed", `You cannot dismiss a player from the provided position for the following reasons.\n\n${errors.join("\n")}`));
            return;
        }
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Dismissal", `Please confirm your dismissal of <@${dismissee.discordId}> from their staff position, or cancel.\n**Please note:** If this player is currently on the Inactive Roster, they will also be released to Free Agency.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Dismissal Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Dismissal Cancelled", `Your dismissal of <@${dismissee.discordId}> has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Dismissal Received", `<@${dismissee.discordId}> has been dismissed from their staff position.`);
        await this.dhs.getQuickConfirmation(command.author, {
            init: { message: confirmationEmbed },
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    await this.transactionService.dismissPlayer(dismissee, position);
                    if (dismissee.role === Role_1.Role.NONE) {
                        await this.transactionService.releasePlayer(dismissee, "FA");
                    }
                }
            },
            onCancel: { message: cancelledEmbed },
            onTimeOut: { message: timedOutEmbed }
        });
    }
    async offer(command) {
        /*
        Create a new offer.
        Verify that the offer is valid, and then post the offer.
        */
        var _a;
        // Parse all the needed args using helper functions
        const [author, team, signee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Offer Failed", "You are not a player. How did you become staff?."));
            return;
        }
        if (!team) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Offer Failed", "I couldn't figure out which team you're on."));
            return;
        }
        if (!signee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Offer Failed", "I couldn't figure out who you're trying to offer."));
            return;
        }
        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifySignPlayer(signee, team);
        if (errors.length) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Offer Failed", `You cannot offer ${signee.name} a position for the following reasons.\n\n${errors.join("\n")}`));
            return;
        }
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Offer", `Please confirm you wish to offer <@${signee.discordId}> a ${signee.league} Active Roster position, or cancel if you don't.`, signee.league);
        const timedOutEmbed = await this.des.getGenericEmbed("Offer Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`, signee.league);
        const cancelledEmbed = await this.des.getGenericEmbed("Offer Cancelled", `Your Active Roster offer to <@${signee.discordId}> has been cancelled.`, signee.league);
        const confirmedEmbed = await this.des.getGenericEmbed("Player Offer Received", `<@${signee.discordId}> has received your Active Roster offer.`, signee.league);
        await this.dhs.getQuickConfirmation(command.author, {
            init: { message: confirmationEmbed },
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    const offer = await this.transactionService.makeOffer(author, signee, team);
                    await this.dmOfferReceived(offer, signee);
                }
            },
            onCancel: { message: cancelledEmbed },
            onTimeOut: { message: timedOutEmbed }
        });
    }
    async release(command) {
        /*
        Release a player.
        */
        var _a;
        // Parse all the needed args using helper functions
        const [author, team, releasee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Release Failed", "You are not a player. How did you become staff?."));
            return;
        }
        if (!releasee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Release Failed", "I couldn't figure out who you're trying to release."));
            return;
        }
        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifyReleasePlayer(author, releasee, team);
        if (errors.length) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Release Failed", `You cannot release ${releasee.name} from your team for the following reasons.\n\n${errors.join("\n")}`));
            return;
        }
        // Confirm
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Release", `Please confirm you wish to release <@${releasee.discordId}>, or cancel if you don't. If they are also staff for your franchise, they will retain that position.`, releasee.league);
        const timedOutEmbed = await this.des.getGenericEmbed("Release Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`, releasee.league);
        const cancelledEmbed = await this.des.getGenericEmbed("Release Cancelled", `You cancelled releasing <@${releasee.discordId}>.`, releasee.league);
        const confirmedEmbed = await this.des.getGenericEmbed("Release Confirmed", `<@${releasee.discordId}> has been released from an playing position on your team.`, releasee.league);
        await this.dhs.getQuickConfirmation(command.author, {
            init: { message: confirmationEmbed },
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    // if the player is staff, don't change their team.
                    // Otherwise, we want whateve the default is for releasing players.
                    await this.transactionService.releasePlayer(releasee, await this.fss.isFranchiseStaff(releasee) ? false : undefined);
                }
            },
            onCancel: { message: cancelledEmbed },
            onTimeOut: { message: timedOutEmbed }
        });
    }
    async revoke(command) {
        /*
        Revoke an offer.
        */
        var _a;
        // Parse all the needed args using helper functions
        const [author, team, revokee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Revokation Failed", "You are not a player. How did you become staff?."));
            return;
        }
        if (!revokee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Revokation Failed", "I couldn't figure out who you're trying to revoke."));
            return;
        }
        const offer = await this.transactionService.getOfferByTeam(revokee, team);
        if (!offer) {
            await this.dmOfferNotFound(command, revokee);
        }
        else {
            const confirmationEmbed = await this.des.getGenericEmbed("Confirm Revokation", `Please confirm you wish to revoke your open offer <@${revokee.discordId}>, or cancel if you don't.`, revokee.league);
            const timedOutEmbed = await this.des.getGenericEmbed("Revokation Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`, revokee.league);
            const cancelledEmbed = await this.des.getGenericEmbed("Revokation Cancelled", `Your Active Roster offer to <@${revokee.discordId}> remains open.`, revokee.league);
            const confirmedEmbed = await this.des.getGenericEmbed("Revocation Confirmed", `You have revoked your Active Roster offer to <@${revokee.discordId}>.`, revokee.league);
            await this.dhs.getQuickConfirmation(command.author, {
                init: { message: confirmationEmbed },
                onConfirm: {
                    message: confirmedEmbed,
                    callback: async () => {
                        await this.transactionService.clearOffer(revokee, offer.id);
                        await this.dmSigneeOfferRevoked(offer, revokee);
                    }
                },
                onCancel: { message: cancelledEmbed },
                onTimeOut: { message: timedOutEmbed }
            });
        }
    }
    async accept(command) {
        /*
        Accept a currently open transaction.
        Deny any other open transactions.
        */
        const player = await this.ps.getPlayerByDiscordId(command.author.id, ["team"]);
        if (!command.args["code"] || isNaN(command.args["code"])) {
            await this.dmPlayerOffers(command, player);
            return;
        }
        // If fail to hit an offer, send them a DM listing their offers, or saying they have none. 
        // Otherwise, process the command.
        const code = Number(command.args["code"]);
        const offer = await this.transactionService.getOfferById(player, code);
        if (!offer) {
            await this.dmPlayerOffers(command, player);
            return;
        }
        // No matter how this goes, we need to clear the offer.
        await this.transactionService.clearOffer(player, offer.id);
        // Get verifications, and if there are any errors, inform the author and stop.
        const team = await this.ts.getTeamByName(offer.team, ["players"]);
        const errors = await this.transactionService.verifyAcceptOffer(player, team, new Date());
        if (errors.length) {
            offer.deniedReason = errors;
            await this.dmSigneeDenied(offer, player);
            await this.dmOffererDenied(offer, player);
            return;
        }
        // Accept the offer and send DM confirmations.
        await this.transactionService.acceptOffer(player, offer);
        await this.dmSigneeAccepted(offer, player);
        await this.dmOffererAccepted(offer, player);
        // Deny all outstanding offers.
        // This is done here because we also want to send out DMs.
        const offers = await this.transactionService.getAllOffersByPlayer(player);
        for (const o of [...offers.filter(e => e.id !== (offer === null || offer === void 0 ? void 0 : offer.id))]) {
            await this.dmOffererRejection(o, player);
            await this.transactionService.clearOffer(player, o.id);
        }
    }
    async reject(command) {
        /*
        Deny a currently open transaction.
        */
        const player = await this.ps.getPlayerByDiscordId(command.author.id);
        if (!command.args["code"] || isNaN(command.args["code"])) {
            await this.dmPlayerOffers(command, player);
            return;
        }
        // If fail to hit an offer, send them a DM listing their offers, or saying they have none. 
        // Otherwise, process the command.
        const code = Number(command.args["code"]);
        const offer = await this.transactionService.getOfferById(player, code);
        if (offer) {
            await this.transactionService.clearOffer(player, code);
            await this.dmSigneeRejection(offer, player);
            await this.dmOffererRejection(offer, player);
        }
        else {
            await this.dmPlayerOffers(command, player);
        }
    }
    async offers(command) {
        /*
        Get a list of offers open to you.
        */
        const player = await this.ps.getPlayerByDiscordId(command.author.id);
        await this.dmPlayerOffers(command, player);
    }
    async dmPlayerUpdated(command, player) {
        var _a, _b, _c, _d, _e;
        await this.dhs.safeDm(command.author, await this.des.getEmbed({
            title: "Player Updated",
            league: player.league,
            fields: [
                {
                    name: "MLEID",
                    text: player.mleid.toString(),
                    inline: true
                },
                {
                    name: "Name",
                    text: player.name,
                    inline: true
                },
                {
                    name: "Team",
                    text: player.team.name,
                    inline: true
                },
                {
                    name: "Salary",
                    text: player.salary.toFixed(1),
                    inline: true
                },
                {
                    name: "Positions",
                    text: `
                        \`FM  :\` ${((_a = player.team.franchiseManager) === null || _a === void 0 ? void 0 : _a.id) === player.id}
                        \`GM  :\` ${((_b = player.team.generalManager) === null || _b === void 0 ? void 0 : _b.id) === player.id}
                        \`AGM :\` ${((_c = player.team.doublesAssistantGeneralManager) === null || _c === void 0 ? void 0 : _c.id) === player.id || ((_d = player.team.standardAssistantGeneralManager) === null || _d === void 0 ? void 0 : _d.id) === player.id}
                        \`PR  :\` ${((_e = player.team.prSupport) === null || _e === void 0 ? void 0 : _e.id) === player.id}`,
                    inline: true
                },
                {
                    name: "Role",
                    text: player.role,
                    inline: true
                }
            ]
        }));
    }
    async dmSigneeAccepted(offer, player) {
        await this.dhs.safeDm(await this.discordClient.users.fetch(player.discordId), await this.des.getGenericEmbed(`You have accepted a${offer.position ? ` **${(0, FranchiseStaff_1.positionToStringAbbr)(offer.position).toUpperCase()}**` : "n **Active Roster**"} offer from ${offer.team}.`, undefined, player.league));
    }
    async dmOffererAccepted(offer, player) {
        await this.dhs.safeDm(await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId), await this.des.getGenericEmbed(`${player.name} has ACCEPTED your offer.`, undefined, player.league));
    }
    async dmSigneeRejection(offer, player) {
        await this.dhs.safeDm(await this.discordClient.users.fetch(player.discordId), await this.des.getGenericEmbed(`You have REJECTED a${offer.position ? ` **${(0, FranchiseStaff_1.positionToStringAbbr)(offer.position).toUpperCase()}**` : "n **Active Roster**"} offer from the ${offer.team}.`, undefined, player.league));
    }
    async dmOffererRejection(offer, player) {
        await this.dhs.safeDm(await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId), await this.des.getGenericEmbed(`${player.name} has REJECTED your ${offer.position ? `${(0, FranchiseStaff_1.positionToStringAbbr)(offer.position).toUpperCase()}` : "Active Roster"} offer.`, undefined, player.league));
    }
    async dmSigneeDenied(offer, player) {
        var _a;
        await this.dhs.safeDm(await this.discordClient.users.fetch(player.discordId), await this.des.getGenericEmbed(`You are unable to accept this offer from the ${offer.team} for the following reasons.`, (_a = offer.deniedReason) === null || _a === void 0 ? void 0 : _a.join("\n"), player.league));
    }
    async dmOffererDenied(offer, player) {
        var _a;
        await this.dhs.safeDm(await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId), await this.des.getGenericEmbed(`${player.name} is unable to accept your offer for the following reasons.`, (_a = offer.deniedReason) === null || _a === void 0 ? void 0 : _a.join("\n"), player.league));
    }
    async dmSigneeOfferRevoked(offer, player) {
        await this.dhs.safeDm(await this.discordClient.users.fetch(player.discordId), await this.des.getGenericEmbed(`Your offer from the ${offer.team} has been revoked by the team.`, undefined, player.league));
    }
    async dmOfferNotFound(command, player) {
        await this.dhs.safeDm(command.author, await this.des.getGenericEmbed(`${player.name} does not have any open offers from you.`, undefined, player.league));
    }
    async dmOfferReceived(offer, player) {
        await this.dhs.safeDm(await this.discordClient.users.fetch(player.discordId), await this.des.getGenericEmbed(`You have been offered a${offer.position ? ` **${(0, FranchiseStaff_1.positionToStringAbbr)(offer.position).toUpperCase()}**` : "n **Active Roster**"} position on the ${offer.team}.`, `Run \`${BotPrefixes_1.BotPrefixes.EMILIO}accept ${offer.id}\` to accept this offer.\nRun \`${BotPrefixes_1.BotPrefixes.EMILIO}reject ${offer.id}\` to reject this offer.\n\nAccepting this offer will deny any other open offers you have.`, player.league));
    }
    async dmPlayerOffers(command, player) {
        const offers = await this.transactionService.getAllOffersByPlayer(player);
        if (!offers.length) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You do not have any open transaction offers.", undefined, player.league));
        }
        else {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Here is a list of your open transaction offers.", `${(await Promise.all(offers.map(this.getOfferString))).join("\n\n") + `\n\nRun \`${BotPrefixes_1.BotPrefixes.EMILIO}accept [code]\` to accept an offer.\nRun \`${BotPrefixes_1.BotPrefixes.EMILIO}reject [code]\` to deny any offer.`}`, player.league));
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], TransactionsCommand.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FranchiseStaffService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "fss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "ps", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "ts", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "transactionService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], TransactionsCommand.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "cs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], TransactionsCommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("seeOffers"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Get a list of all currently open transaction offers",
        documentation: {
            verboseDescription: "Get a list of every currently pending transaction offer in the league"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "seeOffers", null);
__decorate([
    (0, discord_1.Command)("clearOffers"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Clear all pending transaction offers",
        documentation: {
            verboseDescription: "Delete every currently pending transaction offer in the league. **WARNING**: This is not reversible!"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "clearOffers", null);
__decorate([
    (0, discord_1.Command)("assign :team :position :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Set a player to a franchise staff position.",
        documentation: {
            verboseDescription: "Bypass transaction verification and manually set a player to a position on a franchise. **WARNING**: This will overwrite things like waivers!",
            args: {
                team: "The franchise name (must be properly capitalized)",
                position: "The position to which you want to assign the player (ex: f, fm, franchise, franchise manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "assign", null);
__decorate([
    (0, discord_1.Command)("remove :team :position :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Remove a player from a franchise staff position.",
        documentation: {
            verboseDescription: "Bypass transaction verification and manually set a player to a position on a franchise. **WARNING**: This will overwrite things like waivers!",
            args: {
                team: "The franchise name (must be properly capitalized)",
                position: "The position to which you want to assign the player (ex: f, fm, franchise, franchise manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "remove", null);
__decorate([
    (0, discord_1.Command)("sign :team :slot :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Set a player to a roster slot.",
        documentation: {
            verboseDescription: "Bypass transaction verification and manually set a player to a roster slot on a franchise. **WARNING**: This will overwrite things like waivers!",
            args: {
                team: "The franchise name (must be properly capitalized)",
                slot: "The slot to which you want to sign the player (ex: a, b, c, none (for inactive))",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "sign", null);
__decorate([
    (0, discord_1.Command)("appoint :position :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Offer a player a lower franchise staff position than your own.",
        documentation: {
            verboseDescription: "If the player is already on your franchise, this appointment is automatic. Otherwise, they must confirm.",
            args: {
                position: "The position to which you want to assign the player (ex: g, gm, general, general manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "appoint", null);
__decorate([
    (0, discord_1.Command)("dismiss :position :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Dismiss a staff member from a staff position on your franchise.",
        documentation: {
            verboseDescription: "Dismiss a staff member from your franchise. Does not remove them from the roster.",
            args: {
                position: "The position to which you want to assign the player (ex: g, gm, general, general manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "dismiss", null);
__decorate([
    (0, discord_1.Command)("offer :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Offer a player an Active Roster slot on your franchise.",
        documentation: {
            verboseDescription: "Offer a player an Active Roster slot on your franchise. Once you submit this offer, the player will receive a DM and will have 24 hours to accept the offer before it expires.",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "offer", null);
__decorate([
    (0, discord_1.Command)("release :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Release a player from their Active Roster slot.",
        documentation: {
            verboseDescription: "Release a player from their Active Roster slot. Once you submit this release, the player will be moved to waivers. **WARNING**: This is not reversible!",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "release", null);
__decorate([
    (0, discord_1.Command)("revoke :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Revoke an open Active Roster offer you have made previously.",
        documentation: {
            verboseDescription: "Revoke an open Active Roster offer you have made previously. Will notify the player that was offered a spot that the offer has been revoked.",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "revoke", null);
__decorate([
    (0, discord_1.Command)("accept :code"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("accept", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Accept a specified Active Roster offer.",
        documentation: {
            verboseDescription: "Accept an offer to join a team's Active Roster. Accepting one offer will automatically reject any other open offers.",
            args: {
                code: `The transaction code provided in the initial DM. Use \`${BotPrefixes_1.BotPrefixes.EMILIO}offers\` to view any codes if you have forgotten or lost it.`
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "accept", null);
__decorate([
    (0, discord_1.Command)("reject :code"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("reject", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Reject a specified Active Roster offer.",
        documentation: {
            verboseDescription: "Reject an offer to join a team's Active Roster. **WARNING**: This is irreversible, once rejected you will not be able to accept an offer unless a new one is sent from the team.",
            args: {
                code: `The transaction code provided in the initial DM. Use \`${BotPrefixes_1.BotPrefixes.EMILIO}offers\` to view any codes if you have forgotten or lost it.`
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "reject", null);
__decorate([
    (0, discord_1.Command)("offers"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("offers", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "View all your current offers.",
        documentation: {
            verboseDescription: "Retrieve a list of every offer currently open to you, along with the time it was submitted."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TransactionsCommand.prototype, "offers", null);
exports.TransactionsCommand = TransactionsCommand;
