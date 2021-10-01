import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {BotPrefixes} from "../../../models/db/Enums/BotPrefixes";
import {FranchiseStaff, positionToStringAbbr} from "../../../models/db/Enums/FranchiseStaff";
import {Role} from "../../../models/db/Enums/Role";
import {Player} from "../../../models/db/Player/Player.type";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IFranchiseStaffService} from "../../../services/FranchiseStaff/FranchiseStaffService";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ITeamService} from "../../../services/Team/TeamService";
import {ITransactionOffer, ITransactionService} from "../../../services/Transaction/TransactionService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {MikroORM} from "@mikro-orm/core";
import {IContextService} from "../../../services/Context/ContextService";
import {ILogService} from "../../../services/Log/LogService";


export abstract class TransactionsCommand {
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.FranchiseStaffService) fss: IFranchiseStaffService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.TeamService) ts: ITeamService;
    @lazyInject(TYPES.TransactionService) transactionService: ITransactionService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.ContextService) cs: IContextService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    @Command("seeOffers")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get a list of all currently open transaction offers",
        documentation: {
            verboseDescription: "Get a list of every currently pending transaction offer in the league"
        }
    })
    @MLECommand()
    async seeOffers(command: CommandMessage): Promise<void> {
        const offers = await this.transactionService.getAllOffers();
        await this.dhs.safeDm(
            command.author,
            await this.des.getGenericEmbed(
                "Here is a list of all open offers.",
                `${(await Promise.all(offers.map(this.getOfferString))).join("\n\n")}`
            )
        );
    }

    @Command("clearOffers")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Clear all pending transaction offers",
        documentation: {
            verboseDescription: "Delete every currently pending transaction offer in the league. **WARNING**: This is not reversible!"
        }
    })
    @MLECommand()
    async clearOffers(command: CommandMessage): Promise<void> {
        const offers = await this.transactionService.clearAllOffers();
        await this.dhs.safeDm(
            command.author,
            await this.des.getGenericEmbed(
                "The following open offers have been manually purged.",
                `${(await Promise.all(offers.map(this.getOfferString))).join("\n\n")}`
            )
        );
    }
    
    @Command("assign :team :position :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Set a player to a franchise staff position.",
        documentation: {
            verboseDescription: "Bypass transaction verification and manually set a player to a position on a franchise. **WARNING**: This will overwrite things like waivers!",
            args: {
                team: "The franchise name (must be properly capitalized)",
                position: "The position to which you want to assign the player (ex: f, fm, franchise, franchise manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async assign(command: CommandMessage): Promise<void> {
        /*
        As LO set somebody to the specified position.
        This is a powerful command because LO knows what they're doing panDerp
        */
        
        // set the LO flag in the current namespace
        await this.cs.set("isLO", true);

        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You may only ping one player per command usage.")
            );
        }

        // Parse all the needed args using helper functions
        const [author, team, position, appointee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.resolveTeam(command.args["team"], ["players", "captains"]),
            this.fss.resolvePosition(command.args["position"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Assignment Failed", "You are not a player. How did you become LO?")
            );
            return;
        }
        if (!team) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Assignment Failed", "I couldn't figure out the team you specified.")
            );
            return;
        }
        if (!position) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Assignment Failed", "I couldn't figure out which position you're trying to assign.")
            );
            return;
        }
        if (!appointee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Assignment Failed", "I couldn't figure out who you're trying to assign.")
            );
            return;
        }

        // Get verifications, to be displayed to the user before they possibly bypass them.
        const errors = await this.transactionService.verifyAppointPlayer(author, appointee, team, position);

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Assignment Offer", `Please confirm you wish to assign <@${appointee.discordId}> a ${positionToStringAbbr(position).toUpperCase()} position on the ${team.name}, or cancel if you don't.\n\n**Upon verification, the following errors occurred. By confirming this transaction, you will bypass them.**\n\n${errors.join("\n")}`);
        const timedOutEmbed = await this.des.getGenericEmbed("Assignment Offer Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Assignment Offer Cancelled", `Your assignment of <@${appointee.discordId}> to ${positionToStringAbbr(position).toUpperCase()} of the ${team.name} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Assignment Confirmed", `<@${appointee.discordId}> is now ${positionToStringAbbr(position).toUpperCase()} of the ${team.name}.`);

        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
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
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }

    @Command("remove :team :position :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Remove a player from a franchise staff position.",
        documentation: {
            verboseDescription: "Bypass transaction verification and manually set a player to a position on a franchise. **WARNING**: This will overwrite things like waivers!",
            args: {
                team: "The franchise name (must be properly capitalized)",
                position: "The position to which you want to assign the player (ex: f, fm, franchise, franchise manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async remove(command: CommandMessage): Promise<void> {
        /*
        As LO set somebody to the specified position.
        This is a powerful command because LO knows what they're doing panDerp
        */

        // set the LO flag in the current namespace
        await this.cs.set("isLO", true);

        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You may only ping one player per command usage.")
            );
        }

        // Parse all the needed args using helper functions
        const [author, team, position, removee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.resolveTeam(command.args["team"], ["players", "captains"]),
            this.fss.resolvePosition(command.args["position"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Removal Failed", "You are not a player. How did you become LO?")
            );
            return;
        }
        if (!team) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Removal Failed", "I couldn't figure out the team you specified.")
            );
            return;
        }
        if (!position) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Removal Failed", "I couldn't figure out which position you're trying to remove.")
            );
            return;
        }
        if (!removee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Removal Failed", "I couldn't figure out who you're trying to remove.")
            );
            return;
        }

        // Get verifications, to be displayed to the user before they possibly bypass them.
        const errors = await this.transactionService.verifyDismissPlayer(author, removee, team);

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Removal", `Please confirm you wish to remove <@${removee.discordId}> from a ${positionToStringAbbr(position).toUpperCase()} position on the ${team.name}, or cancel if you don't.\n\n**Upon verification, the following errors occurred. By confirming this transaction, you will bypass them.**\n\n${errors.join("\n")}`);
        const timedOutEmbed = await this.des.getGenericEmbed("Removal Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Removal Cancelled", `Your removal of <@${removee.discordId}> from a ${positionToStringAbbr(position).toUpperCase()} position on the ${team.name} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Removal Confirmed", `<@${removee.discordId}> has been removed from a ${positionToStringAbbr(position).toUpperCase()} position on the ${team.name}.`);

        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    await this.transactionService.dismissPlayer(removee, position);
                }
            },
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }

    @Command("sign :team :slot :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Set a player to a roster slot.",
        documentation: {
            verboseDescription: "Bypass transaction verification and manually set a player to a roster slot on a franchise. **WARNING**: This will overwrite things like waivers!",
            args: {
                team: "The franchise name (must be properly capitalized)",
                slot: "The slot to which you want to sign the player (ex: a, b, c, none (for inactive))",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async sign(command: CommandMessage): Promise<void> {
        /*
        As LO set somebody to the specified roster slot.
        This is a powerful command because LO knows what they're doing panDerp
        */
        
        // set LO flag in request context
        await this.cs.set("isLO", true);

        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You may only ping one player per command usage.")
            );
        }

        // Parse all the needed args using helper functions
        const [author, team, slot, signee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.resolveTeam(command.args["team"], ["players", "captains"]),
            this.dhs.resolveSlot(command.args["slot"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Signing Failed", "You are not a player. How did you become LO?")
            );
            return;
        }
        if (!team) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Signing Failed", "I couldn't figure out the team you specified.")
            );
            return;
        }
        if (!slot) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Signing Failed", "I couldn't figure out which position you're trying to sign.")
            );
            return;
        }
        if (!signee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Signing Failed", "I couldn't figure out who you're trying to sign.")
            );
            return;
        }

        // Get verifications, to be displayed to the user before they possibly bypass them.
        const errors = await this.transactionService.verifySignPlayer(signee, team, slot);

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Signing", `Please confirm you wish to sign <@${signee.discordId}> to the ${team.name} as ${slot}, or cancel if you don't.\n\n**Upon verification, the following errors occurred. By confirming this transaction, you will bypass them.**\n\n${errors.join("\n")}`);
        const timedOutEmbed = await this.des.getGenericEmbed("Signing Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Signing Cancelled", `Your assignment of <@${signee.discordId}> to the ${team.name} as ${slot} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Signing Confirmed", `<@${signee.discordId}> is now ${slot} on the ${team.name}.`);        
        
        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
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
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }

    @Command("appointGM :team :position :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Appoint a General Manager for a Franchise",
        documentation: {
            verboseDescription: "Appoints General Managers for Franchise.",
            args: {
                team: "The full name of the team to which you are appointing a player as GM",
                position: "The position to which you want to assign the player (ex: g, gm, general, general manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async appointGM(command: CommandMessage): Promise<void> {
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You may only ping one player per command usage.")
            );
        }

        // Parse all the needed args using helper functions
        const [author, team, appointee, position] = await Promise.all([
            this.ps.resolvePlayer(command.author.id),
            this.ts.getTeamByName(command.args["team"], ["players", "captains"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"]),
            this.fss.resolvePosition(command.args["position"])
        ]);

        // Make sure everything is defined
        if (!author){
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!position) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out which position you're trying to appoint.")
            );
            return;
        }
        if (!appointee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out who you mentioned.")
            );
            return;
        }
        if (!team) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out which team you mentioned")
            );
            return;
        }

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Appointment Offer", `Please confirm you wish to offer <@${appointee.discordId}> a ${positionToStringAbbr(position).toUpperCase()} position, or cancel if you don't.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Appointment Offer Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Appointment Offer Cancelled", `Your ${positionToStringAbbr(position).toUpperCase()} offer to <@${appointee.discordId}> has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Appointment Offer Received", `<@${appointee.discordId}> has received your ${positionToStringAbbr(position).toUpperCase()} offer.`);

        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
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
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }


    @Command("appoint :position :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Offer a player a lower franchise staff position than your own.",
        documentation: {
            verboseDescription: "If the player is already on your franchise, this appointment is automatic. Otherwise, they must confirm.",
            args: {
                position: "The position to which you want to assign the player (ex: g, gm, general, general manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async appoint(command: CommandMessage): Promise<void> {
        /*
        Appoint somebody to a franchise position that is lower than your own. 
        */

        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You may only ping one player per command usage.")
            );
        }

        // Parse all the needed args using helper functions
        const [author, team, appointee, position] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"]),
            this.fss.resolvePosition(command.args["position"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!position) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out which position you're trying to appoint.")
            );
            return;
        }
        if (!appointee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out who you mentioned.")
            );
            return;
        }

        if(position === FranchiseStaff.GENERAL_MANAGER){
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "You must contact League Operations to receive approval to appoint a General Manager")
            );
            return;
        }

        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifyAppointPlayer(author, appointee, team, position);
        if (errors.length) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", `You cannot appoint a player the provided position for the following reasons.\n\n${errors.join("\n")}`)
            );
            return;
        }

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Appointment Offer", `Please confirm you wish to offer <@${appointee.discordId}> a ${positionToStringAbbr(position).toUpperCase()} position, or cancel if you don't.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Appointment Offer Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Appointment Offer Cancelled", `Your ${positionToStringAbbr(position).toUpperCase()} offer to <@${appointee.discordId}> has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Appointment Offer Received", `<@${appointee.discordId}> has received your ${positionToStringAbbr(position).toUpperCase()} offer.`);

        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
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
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }

    @Command("dismiss :position :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Dismiss a staff member from a staff position on your franchise.",
        documentation: {
            verboseDescription: "Dismiss a staff member from your franchise. Does not remove them from the roster.",
            args: {
                position: "The position to which you want to assign the player (ex: g, gm, general, general manager)",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async dismiss(command: CommandMessage): Promise<void> {
        /*
        Appoint somebody to a franchise position that is lower than your own. 
        */

        // Only one mention please
        if (command.mentions.users.size > 1) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You may only ping one player per command usage.")
            );
        }

        // Parse all the needed args using helper functions
        const [author, position, team, dismissee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.fss.resolvePosition(command.args["position"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Dismissal Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!position) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Dismissal Failed", "I couldn't figure out which position you're trying to dismiss.")
            );
            return;
        }
        if (!dismissee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Dismissal Failed", "I couldn't figure out who you're trying to dismiss.")
            );
            return;
        }

        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifyDismissPlayer(author, dismissee, team);
        if (errors.length) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Dismissal Failed", `You cannot dismiss a player from the provided position for the following reasons.\n\n${errors.join("\n")}`)
            );
            return;
        }

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Dismissal", `Please confirm your dismissal of <@${dismissee.discordId}> from their staff position, or cancel.\n**Please note:** If this player is currently on the Inactive Roster, they will also be released to Free Agency.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Dismissal Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`);
        const cancelledEmbed = await this.des.getGenericEmbed("Dismissal Cancelled", `Your dismissal of <@${dismissee.discordId}> has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Dismissal Received", `<@${dismissee.discordId}> has been dismissed from their staff position.`);

        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    await this.transactionService.dismissPlayer(dismissee, position);
                    if (dismissee.role === Role.NONE) {
                        await this.transactionService.releasePlayer(dismissee, "FA");
                    }
                }
            },
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }

    @Command("offer :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Offer a player an Active Roster slot on your franchise.",
        documentation: {
            verboseDescription: "Offer a player an Active Roster slot on your franchise. Once you submit this offer, the player will receive a DM and will have 24 hours to accept the offer before it expires.",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async offer(command: CommandMessage): Promise<void> {
        /*
        Create a new offer.
        Verify that the offer is valid, and then post the offer.
        */

        // Parse all the needed args using helper functions
        const [author, team, signee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Offer Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!team) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Offer Failed", "I couldn't figure out which team you're on.")
            );
            return;
        }
        if (!signee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Offer Failed", "I couldn't figure out who you're trying to offer.")
            );
            return;
        }

        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifySignPlayer(signee, team);
        if (errors.length) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Offer Failed", `You cannot offer ${signee.name} a position for the following reasons.\n\n${errors.join("\n")}`)
            );
            return;
        }

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Offer", `Please confirm you wish to offer <@${signee.discordId}> a ${signee.league} Active Roster position, or cancel if you don't.`, signee.league);
        const timedOutEmbed = await this.des.getGenericEmbed("Offer Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`, signee.league);
        const cancelledEmbed = await this.des.getGenericEmbed("Offer Cancelled", `Your Active Roster offer to <@${signee.discordId}> has been cancelled.`, signee.league);
        const confirmedEmbed = await this.des.getGenericEmbed("Player Offer Received", `<@${signee.discordId}> has received your Active Roster offer.`, signee.league);

        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    const offer = await this.transactionService.makeOffer(author, signee, team);
                    await this.dmOfferReceived(offer, signee);
                }
            },
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }

    @Command("release :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Release a player from their Active Roster slot.",
        documentation: {
            verboseDescription: "Release a player from their Active Roster slot. Once you submit this release, the player will be moved to waivers. **WARNING**: This is not reversible!",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async release(command: CommandMessage): Promise<void> {
        /*
        Release a player.
        */

        // Parse all the needed args using helper functions
        const [author, team, releasee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Release Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!releasee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Release Failed", "I couldn't figure out who you're trying to release.")
            );
            return;
        }

        // Get verifications, and if there are any errors, inform the author and stop.
        const errors = await this.transactionService.verifyReleasePlayer(author, releasee, team);
        if (errors.length) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Release Failed", `You cannot release ${releasee.name} from your team for the following reasons.\n\n${errors.join("\n")}`)
            );
            return;
        }

        // Confirm
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Release", `Please confirm you wish to release <@${releasee.discordId}>, or cancel if you don't. If they are also staff for your franchise, they will retain that position.`, releasee.league);
        const timedOutEmbed = await this.des.getGenericEmbed("Release Timed Out", `Confirmation timed out, please use \`${command.prefix}${command.commandName}\` again.`, releasee.league);
        const cancelledEmbed = await this.des.getGenericEmbed("Release Cancelled", `You cancelled releasing <@${releasee.discordId}>.`, releasee.league);
        const confirmedEmbed = await this.des.getGenericEmbed("Release Confirmed", `<@${releasee.discordId}> has been released from an playing position on your team.`, releasee.league);
        
        await this.dhs.getQuickConfirmation(command.author, {
            init: {message: confirmationEmbed},
            onConfirm: {
                message: confirmedEmbed,
                callback: async () => {
                    // if the player is staff, don't change their team.
                    // Otherwise, we want whateve the default is for releasing players.
                    await this.transactionService.releasePlayer(releasee, await this.fss.isFranchiseStaff(releasee) ? false : undefined);
                }
            },
            onCancel: {message: cancelledEmbed},
            onTimeOut: {message: timedOutEmbed}
        });
    }

    @Command("revoke :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Revoke an open Active Roster offer you have made previously.",
        documentation: {
            verboseDescription: "Revoke an open Active Roster offer you have made previously. Will notify the player that was offered a spot that the offer has been revoked.",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async revoke(command: CommandMessage): Promise<void> {
        /*
        Revoke an offer.
        */

        // Parse all the needed args using helper functions
        const [author, team, revokee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByPlayerDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Revokation Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!revokee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Revokation Failed", "I couldn't figure out who you're trying to revoke.")
            );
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
                init: {message: confirmationEmbed},
                onConfirm: {
                    message: confirmedEmbed,
                    callback: async () => {
                        await this.transactionService.clearOffer(revokee, offer.id);
                        await this.dmSigneeOfferRevoked(offer, revokee);
                    }
                },
                onCancel: {message: cancelledEmbed},
                onTimeOut: {message: timedOutEmbed}
            });
        }
    }

    @Command("accept :code")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("accept", 10),
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Accept a specified Active Roster offer.",
        documentation: {
            verboseDescription: "Accept an offer to join a team's Active Roster. Accepting one offer will automatically reject any other open offers.",
            args: {
                code: `The transaction code provided in the initial DM. Use \`${BotPrefixes.EMILIO}offers\` to view any codes if you have forgotten or lost it.`
            }
        }
    })
    @MLECommand()
    async accept(command: CommandMessage): Promise<void> {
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
        for (const o of [...offers.filter(e => e.id !== offer?.id)]) {
            await this.dmOffererRejection(o, player);
            await this.transactionService.clearOffer(player, o.id);
        }
    }

    @Command("reject :code")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("reject", 10),
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Reject a specified Active Roster offer.",
        documentation: {
            verboseDescription: "Reject an offer to join a team's Active Roster. **WARNING**: This is irreversible, once rejected you will not be able to accept an offer unless a new one is sent from the team.",
            args: {
                code: `The transaction code provided in the initial DM. Use \`${BotPrefixes.EMILIO}offers\` to view any codes if you have forgotten or lost it.`
            }
        }
    })
    @MLECommand()
    async reject(command: CommandMessage): Promise<void> {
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

    @Command("offers")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("offers", 10),
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "View all your current offers.",
        documentation: {
            verboseDescription: "Retrieve a list of every offer currently open to you, along with the time it was submitted."
        }
    })
    @MLECommand()
    async offers(command: CommandMessage): Promise<void> {
        /*
        Get a list of offers open to you.
        */

        const player = await this.ps.getPlayerByDiscordId(command.author.id);
        await this.dmPlayerOffers(command, player);
    }
    
    async dmPlayerUpdated(command: CommandMessage, player: Player): Promise<void> {
        await this.dhs.safeDm(
            command.author,
            await this.des.getEmbed({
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
                        \`FM  :\` ${player.team.franchiseManager?.id === player.id}
                        \`GM  :\` ${player.team.generalManager?.id === player.id}
                        \`AGM :\` ${player.team.doublesAssistantGeneralManager?.id === player.id || player.team.standardAssistantGeneralManager?.id === player.id}
                        \`PR  :\` ${player.team.prSupport?.id === player.id}`,
                        inline: true
                    },
                    {
                        name: "Role",
                        text: player.role,
                        inline: true
                    }
                ]
            }
            )
        );
    }

    async dmSigneeAccepted(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `You have accepted a${offer.position ? ` **${positionToStringAbbr(offer.position).toUpperCase()}**` : "n **Active Roster**"} offer from ${offer.team}.`,
                undefined,
                player.league
            )
        );
    }

    async dmOffererAccepted(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
            await this.des.getGenericEmbed(
                `${player.name} has ACCEPTED your offer.`,
                undefined,
                player.league
            )
        );
    }

    async dmSigneeRejection(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `You have REJECTED a${offer.position ? ` **${positionToStringAbbr(offer.position).toUpperCase()}**` : "n **Active Roster**"} offer from the ${offer.team}.`,
                undefined,
                player.league
            )
        );
    }

    async dmOffererRejection(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
            await this.des.getGenericEmbed(
                `${player.name} has REJECTED your ${offer.position ? `${positionToStringAbbr(offer.position).toUpperCase()}` : "Active Roster"} offer.`,
                undefined,
                player.league
            )
        );
    }

    async dmSigneeDenied(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `You are unable to accept this offer from the ${offer.team} for the following reasons.`,
                offer.deniedReason?.join("\n"),
                player.league
            )
        );
    }

    async dmOffererDenied(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
            await this.des.getGenericEmbed(
                `${player.name} is unable to accept your offer for the following reasons.`,
                offer.deniedReason?.join("\n"),
                player.league
            )
        );
    }

    async dmSigneeOfferRevoked(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `Your offer from the ${offer.team} has been revoked by the team.`,
                undefined,
                player.league
            )
        );
    }

    async dmOfferNotFound(command: CommandMessage, player: Player): Promise<void> {
        await this.dhs.safeDm(
            command.author,
            await this.des.getGenericEmbed(
                `${player.name} does not have any open offers from you.`,
                undefined,
                player.league
            )
        );
    }

    async dmOfferReceived(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `You have been offered a${offer.position ? ` **${positionToStringAbbr(offer.position).toUpperCase()}**` : "n **Active Roster**"} position on the ${offer.team}.`,
                `Run \`${BotPrefixes.EMILIO}accept ${offer.id}\` to accept this offer.\nRun \`${BotPrefixes.EMILIO}reject ${offer.id}\` to reject this offer.\n\nAccepting this offer will deny any other open offers you have.`,
                player.league
            )
        );
    }

    async dmPlayerOffers(command: CommandMessage, player: Player): Promise<void> {
        const offers = await this.transactionService.getAllOffersByPlayer(player);
        if (!offers.length) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "You do not have any open transaction offers.",
                    undefined,
                    player.league
                )
            );
        }
        else {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "Here is a list of your open transaction offers.",
                    `${(await Promise.all(offers.map(this.getOfferString))).join("\n\n") + `\n\nRun \`${BotPrefixes.EMILIO}accept [code]\` to accept an offer.\nRun \`${BotPrefixes.EMILIO}reject [code]\` to deny any offer.`}`,
                    player.league
                )
            );
        }
    }

    getOfferString = async (offer: ITransactionOffer): Promise<string> => {
        const player = await this.ps.getPlayerById(offer.signee);
        return `\`CODE: ${offer.id.toString().padStart(5)}\` **${player.team.name} ${player.name}** to **${offer.team} ${offer.position ? `${positionToStringAbbr(offer.position).toUpperCase()}` : "Player"}**\n--> *made at ${new Date(offer.timestamp).toLocaleString()}*`;
    }
}
