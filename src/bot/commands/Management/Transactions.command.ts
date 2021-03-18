import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MessageReaction} from "discord.js";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {FranchiseStaff, positionToStringAbbr} from "../../../models/db/Enums/FranchiseStaff";
import {Unicode} from "../../../models/db/Enums/Unicode";
import {Player} from "../../../models/db/Player/Player.type";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";
import {IFranchiseStaffService} from "../../../services/FranchiseStaff/FranchiseStaffService";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ITeamManagementService} from "../../../services/Team/TeamManagementService";
import {ITeamService} from "../../../services/Team/TeamService";
import {ITransactionOffer, ITransactionService} from "../../../services/Transaction/TransactionService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {CollectorFilterFunction, CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper} from "../../helpers/CollectorHelpers";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class TransactionsCommand {
    @lazyInject(TYPES.BrandingService) bs: IBrandingService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.FranchiseStaffService) fss: IFranchiseStaffService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.TeamService) ts: ITeamService;
    @lazyInject(TYPES.TeamManagementService) tms: ITeamManagementService;
    @lazyInject(TYPES.TransactionService) transactionService: ITransactionService;

    @Command("seeOffers")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get a list of all currently open transaction offers.",
        documentation: {
            verboseDescription: "Get every currently pending offer and list them in a single embed."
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
        description: "Clear all pending offers, and view a list of what was cleared.",
        documentation: {
            verboseDescription: "Delete every currently pending offer. WARNING: This is not reversible!"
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
            verboseDescription: "Bypass transaction verification and manually set a player to a position on a franchise. WARNING: This will overwrite things like waivers!",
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
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out which position you're trying to assign.")
            );
            return;
        }
        if (!appointee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out who you're trying to assign.")
            );
            return;
        }

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Assignment Offer", `Please confirm you wish to assign <@${appointee.discordId}> a ${positionToStringAbbr(position).toUpperCase()} position on the ${team.name}, or cancel if you don't.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Assignment Offer Timed Out", "Confirmation timed out, please use `!assign` again.");
        const cancelledEmbed = await this.des.getGenericEmbed("Assignment Offer Cancelled", `Your assignment of <@${appointee.discordId} to ${positionToStringAbbr(position).toUpperCase()} of the ${team.name} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Assignment Confirmed", `<@${appointee.discordId}> is now ${positionToStringAbbr(position).toUpperCase()} of the ${team.name}.`);

        const safeDmResponse = await this.dhs.safeDm(
            command.author,
            confirmationEmbed
        );
        if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to assign.`);
        const confirmationMessage = safeDmResponse.message;

        const confirmationCollector = new MultiMessageCollectorHelper(command);

        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.CANCEL:
                    confirmationMessage.edit(cancelledEmbed);
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };

        // Only let command author confirm the appointment
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30 * 1000,
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                const offer = await this.transactionService.makeOffer(author, appointee, team, "LO", position);
                if (offer.deniedReason) {
                    await this.dmOffererDenied(offer, appointee);
                }
                else {
                    await this.transactionService.clearOffer(appointee, offer.id);
                    await this.transactionService.signPlayer(appointee, team);
                    await this.fss.assignFranchiseStaff(team, appointee, position);
                    await this.dmSigneeAccepted(offer, appointee);
                    await this.dmPlayerUpdated(command, appointee);
                    confirmationMessage.edit(confirmedEmbed);
                }
            } else {
                confirmationMessage.edit(timedOutEmbed);
            }
        });

        confirmationCollector.start();

        confirmationMessage.react(Unicode.CHECKMARK_GREEN)
            .then(() => {
                confirmationMessage.react(Unicode.CANCEL);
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
            verboseDescription: "Bypass transaction verification and manually set a player to a roster slot on a franchise. WARNING: This will overwrite things like waivers!",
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
        if (!slot) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out which position you're trying to assign.")
            );
            return;
        }
        if (!signee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out who you're trying to assign.")
            );
            return;
        }

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Signing", `Please confirm you wish to sign <@${signee.discordId}> to the ${team.name} as ${slot}, or cancel if you don't.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Signing Timed Out", "Confirmation timed out, please use `!sign` again.");
        const cancelledEmbed = await this.des.getGenericEmbed("Signing Cancelled", `Your assignment of <@${signee.discordId} to the ${team.name} as ${slot} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Signing Confirmed", `<@${signee.discordId}> is now ${slot} on the ${team.name}.`);

        const safeDmResponse = await this.dhs.safeDm(
            command.author,
            confirmationEmbed
        );
        if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to assign.`);
        const confirmationMessage = safeDmResponse.message;

        const confirmationCollector = new MultiMessageCollectorHelper(command);

        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.CANCEL:
                    confirmationMessage.edit(cancelledEmbed);
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };

        // Only let command author confirm the appointment
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30 * 1000,
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                const offer = await this.transactionService.makeOffer(author, signee, team, "LO");
                if (offer.deniedReason) {
                    await this.dmOffererDenied(offer, signee);
                }
                else {
                    await this.transactionService.clearOffer(signee, offer.id);
                    await this.transactionService.signPlayer(signee, team);
                    await this.dmSigneeAccepted(offer, signee);
                    await this.dmPlayerUpdated(command, signee);
                    confirmationMessage.edit(confirmedEmbed);
                }
            } else {
                confirmationMessage.edit(timedOutEmbed);
            }
        });

        confirmationCollector.start();

        confirmationMessage.react(Unicode.CHECKMARK_GREEN)
            .then(() => {
                confirmationMessage.react(Unicode.CANCEL);
            });
    }

    @Command("appoint :position :mention")
    @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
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
            this.ts.getTeamByDiscordId(command.author.id, ["players", "captains"]),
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
        if (!team) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "I couldn't figure out which team you're on.")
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

        // Only teammates and FAs can be appointed
        if (![team.name, "FA"].includes(appointee.team.name)) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", `You cannot appoint ${appointee.name}, they are not either on your team, or a Free Agent.`)
            );
            return;
        }

        const staffWhoCanAppoint = {
            [team.franchiseManager?.id ?? ""]: FranchiseStaff.FRANCHISE_MANAGER,
            [team.generalManager?.id ?? ""]: FranchiseStaff.GENERAL_MANAGER,
            [team.standardAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
            [team.doublesAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER
        };
        const authorPosition = staffWhoCanAppoint[author.id];

        // Don't let staff appoint staff that's higher than them (Captain can't appoint AGM, AGM can't appoint GM, etc)
        if (authorPosition > position) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Appointment Failed", "You cannot appoint a player to a higher team staff position than yourself.")
            );
            return;
        }

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Appointment Offer", `Please confirm you wish to offer <@${appointee.discordId}> a ${positionToStringAbbr(position).toUpperCase()} position, or cancel if you don't.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Appointment Offer Timed Out", "Confirmation timed out, please use `!appoint` again.");
        const cancelledEmbed = await this.des.getGenericEmbed("Appointment Offer Cancelled", `Your ${positionToStringAbbr(position).toUpperCase()} offer to <@${appointee.discordId} has been cancelled.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Appointment Offer Received", `<@${appointee.discordId}> has received your ${positionToStringAbbr(position).toUpperCase()} offer.`);

        const safeDmResponse = await this.dhs.safeDm(
            command.author,
            confirmationEmbed
        );
        if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to revoke an offer.`);
        const confirmationMessage = safeDmResponse.message;

        const confirmationCollector = new MultiMessageCollectorHelper(command);

        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.CANCEL:
                    confirmationMessage.edit(cancelledEmbed);
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };

        // Only let command author confirm the appointment
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30 * 1000,
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                const offer = await this.transactionService.makeOffer(author, appointee, team, "APPOINT", position);
                if (offer.deniedReason) {
                    await this.dmOffererDenied(offer, appointee);
                }
                else {
                    // If they're already on the team, just do the thing and clear the offer
                    if (team.name === appointee.team.name) {
                        await this.transactionService.clearOffer(appointee, offer.id);
                        await this.transactionService.signPlayer(appointee, team);
                        await this.fss.assignFranchiseStaff(team, appointee, position);
                        await this.dmSigneeAccepted(offer, appointee);
                    }
                    // Otherwise we need to confirm
                    else {
                        await this.dmOfferReceived(offer, appointee);
                    }
                }
                confirmationMessage.edit(confirmedEmbed);
            } else {
                confirmationMessage.edit(timedOutEmbed);
            }
        });

        confirmationCollector.start();

        confirmationMessage.react(Unicode.CHECKMARK_GREEN)
            .then(() => {
                confirmationMessage.react(Unicode.CANCEL);
            });
    }

    @Command("discharge :mention")
    @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Discharge a staff member from their staff position on your franchise.",
        documentation: {
            verboseDescription: "Discharge a staff member from your franchise. Does not remove them from the roster.",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async discharge(command: CommandMessage): Promise<void> {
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
        const [author, team, dischargee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ts.getTeamByDiscordId(command.author.id, ["players", "captains"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Discharge Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!dischargee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Discharge Failed", "I couldn't figure out who you're trying to discharge.")
            );
            return;
        }

        // Don't let somebody discharge somebody on another team
        if (team.name !== dischargee.team.name) {
            console.log([team.name, dischargee.team.name]);
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Discharge Failed", `You cannot discharge ${dischargee.name}, they are not on your team.`)
            );
            return;
        }

        const staffThatCanDischarge = {
            [team.franchiseManager?.id ?? ""]: FranchiseStaff.FRANCHISE_MANAGER,
            [team.generalManager?.id ?? ""]: FranchiseStaff.GENERAL_MANAGER,
            [team.standardAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
            [team.doublesAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER
        };
        const authorPosition = staffThatCanDischarge[author.id];

        // Don't let staff discharge staff that's higher than them (Captain can't discharge AGM, AGM can't discharge GM, etc)
        const dischargeePosition = staffThatCanDischarge[dischargee.id];
        if (authorPosition > dischargeePosition) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Discharge Failed", "You cannot discharge a player with a higher team staff position than yourself.")
            );
            return;
        }

        if (team.name === dischargee.team.name) {
            const confirmationEmbed = await this.des.getGenericEmbed("Confirm Discharge", `Please confirm your discharge of <@${dischargee.discordId}> from their staff position, or cancel.`);
            const timedOutEmbed = await this.des.getGenericEmbed("Discharge Timed Out", "Confirmation timed out, please use `!discharge` again.");
            const cancelledEmbed = await this.des.getGenericEmbed("Discharge Cancelled", `Your discharge of <@${dischargee.discordId} has been cancelled.`);
            const confirmedEmbed = await this.des.getGenericEmbed("Discharge Received", `<@${dischargee.discordId}> has been discharged from their staff position.`);

            const safeDmResponse = await this.dhs.safeDm(
                command.author,
                confirmationEmbed
            );
            if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to revoke an offer.`);
            const confirmationMessage = safeDmResponse.message;

            const confirmationCollector = new MultiMessageCollectorHelper(command);

            let isConfirmed = false;
            const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
                switch (reaction.emoji.name) {
                    case Unicode.CHECKMARK_GREEN:
                        isConfirmed = true;
                        return [CollectorHelperExitStatus.SUCCESS];
                    case Unicode.CANCEL:
                        confirmationMessage.edit(cancelledEmbed);
                        return [CollectorHelperExitStatus.SUCCESS];
                    default:
                        return [CollectorHelperExitStatus.WAIT];
                }
            };

            // Only let command author confirm the discharge
            const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

            confirmationCollector.add(confirmationFunc, {
                collectorType: CollectorType.REACTION,
                collectorTarget: confirmationMessage,
                timeout: 30 * 1000,
                filter: filterFunc
            }, {
                resetTimerOnWait: true
            });

            confirmationCollector.finally(async () => {
                if (isConfirmed) {
                    await this.fss.removePlayerFromFranchiseStaff(dischargee, team);
                    confirmationMessage.edit(confirmedEmbed);
                } else {
                    confirmationMessage.edit(timedOutEmbed);
                }
            });

            confirmationCollector.start();

            confirmationMessage.react(Unicode.CHECKMARK_GREEN)
                .then(() => {
                    confirmationMessage.react(Unicode.CANCEL);
                });


        }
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
            verboseDescription: "Once you submit this offer, the player will receive a DM and will have 24 hours to accept the offer before it expires.",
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
            this.ts.getTeamByDiscordId(command.author.id, ["players", "captains"]),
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

        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Offer", `Please confirm you wish to offer <@${signee.discordId}> a ${signee.league} Active Roster position, or cancel if you don't.`, signee.league);
        const timedOutEmbed = await this.des.getGenericEmbed("Offer Timed Out", "Confirmation timed out, please use `!offer` again.", signee.league);
        const cancelledEmbed = await this.des.getGenericEmbed("Offer Cancelled", `Your Active Roster offer to <@${signee.discordId} has been cancelled.`, signee.league);
        const confirmedEmbed = await this.des.getGenericEmbed("Player Offer Received", `<@${signee.discordId}> has received your Active Roster offer.`, signee.league);

        const safeDmResponse = await this.dhs.safeDm(
            command.author,
            confirmationEmbed
        );
        if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to revoke an offer.`);
        const confirmationMessage = safeDmResponse.message;

        const confirmationCollector = new MultiMessageCollectorHelper(command);

        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.CANCEL:
                    confirmationMessage.edit(cancelledEmbed);
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };

        // Only let command author confirm the offer
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30 * 1000,
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                const offer = await this.transactionService.makeOffer(author, signee, team);
                if (offer.deniedReason) {
                    await this.dmOffererDenied(offer, signee);
                }
                else {
                    await this.dmOfferReceived(offer, signee);
                    confirmationMessage.edit(confirmedEmbed);
                }
            } else {
                confirmationMessage.edit(timedOutEmbed);
            }
        });

        confirmationCollector.start();

        confirmationMessage.react(Unicode.CHECKMARK_GREEN)
            .then(() => {
                confirmationMessage.react(Unicode.CANCEL);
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
            verboseDescription: "Once you submit this release, the player will be moved to waivers. WARNING: This is not reversible!",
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
            this.ts.getTeamByDiscordId(command.author.id, ["players", "captains"]),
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

        // Don't let somebody release somebody on another team
        if (team.name !== releasee.team.name) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Release Failed", `You cannot release ${releasee.name}, they are not on your team.`)
            );
            return;
        }
        
        const staffThatCanRelease = {
            [team.franchiseManager?.id ?? ""]: FranchiseStaff.FRANCHISE_MANAGER,
            [team.generalManager?.id ?? ""]: FranchiseStaff.GENERAL_MANAGER,
            [team.standardAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
            [team.doublesAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER
        };
        const authorPosition = staffThatCanRelease[author.id];

        // Only AGM, GM, and FM can release player's
        if (authorPosition === undefined) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Release Failed", "Only FMs, GMs, and AGMs can release players.")
            );
            return;
        }
            
        // Don't let staff release staff that's higher than them (Captain can't release AGM, AGM can't release GM, etc)
        const releaseePosition = staffThatCanRelease[releasee.id];
        if (authorPosition > releaseePosition) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Release Failed", "You cannot release a player with a higher team staff position than yourself.")
            );
            return;
        }

        // Confirm
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Release", `Please confirm you wish to release <@${releasee.discordId}>, or cancel if you don't.`, releasee.league);
        const timedOutEmbed = await this.des.getGenericEmbed("Release Timed Out", "Confirmation timed out, please use !release again.", releasee.league);
        const cancelledEmbed = await this.des.getGenericEmbed("Release Cancelled", `You cancelled releasing <@${releasee.discordId}.`, releasee.league);
        const confirmedEmbed = await this.des.getGenericEmbed("Player Released", `<@${releasee.discordId}> has been released from your team.`, releasee.league);

        const safeDmResponse = await this.dhs.safeDm(
            command.author,
            confirmationEmbed
        );
        if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to release a player.`);
        const confirmationMessage = safeDmResponse.message;

        const confirmationCollector = new MultiMessageCollectorHelper(command);

        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.CANCEL:
                    confirmationMessage.edit(cancelledEmbed);
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };

        // Only let command author confirm the release
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30 * 1000,
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                await this.transactionService.releasePlayer(releasee);
                confirmationMessage.edit(confirmedEmbed);
            } else {
                confirmationMessage.edit(timedOutEmbed);
            }
        });

        confirmationCollector.start();

        confirmationMessage.react(Unicode.CHECKMARK_GREEN)
            .then(() => {
                confirmationMessage.react(Unicode.CANCEL);
            });
    }



    @Command("revoke :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Revoke an open Active Roster offer.",
        documentation: {
            verboseDescription: "Cancel an offer you previously made.",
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
            this.ts.getTeamByDiscordId(command.author.id, ["players", "captains"]),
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
                await this.des.getGenericEmbed("Revokation Failed", "I couldn't figure out who you're trying to offer.")
            );
            return;
        }

        const offer = await this.transactionService.getOfferByTeam(revokee, team);
        if (!offer) {
            await this.dmOfferNotFound(command, revokee);
        }
        else {
            const confirmationEmbed = await this.des.getGenericEmbed("Confirm Revokation", `Please confirm you wish to revoke your open offer <@${revokee.discordId}>, or cancel if you don't.`, revokee.league);
            const timedOutEmbed = await this.des.getGenericEmbed("Revokation Timed Out", "Confirmation timed out, please use `!revoke` again.", revokee.league);
            const cancelledEmbed = await this.des.getGenericEmbed("Revokation Cancelled", `Your Active Roster offer to <@${revokee.discordId} remains open.`, revokee.league);
            const confirmedEmbed = await this.des.getGenericEmbed("Player Offer Revoked", `You have revoked your Active Roster offer to <@${revokee.discordId}>.`, revokee.league);

            const safeDmResponse = await this.dhs.safeDm(
                command.author,
                confirmationEmbed
            );
            if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to revoke an offer.`);
            const confirmationMessage = safeDmResponse.message;

            const confirmationCollector = new MultiMessageCollectorHelper(command);

            let isConfirmed = false;
            const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
                switch (reaction.emoji.name) {
                    case Unicode.CHECKMARK_GREEN:
                        isConfirmed = true;
                        return [CollectorHelperExitStatus.SUCCESS];
                    case Unicode.CANCEL:
                        confirmationMessage.edit(cancelledEmbed);
                        return [CollectorHelperExitStatus.SUCCESS];
                    default:
                        return [CollectorHelperExitStatus.WAIT];
                }
            };

            // Only let command author confirm the revokation
            const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

            confirmationCollector.add(confirmationFunc, {
                collectorType: CollectorType.REACTION,
                collectorTarget: confirmationMessage,
                timeout: 30 * 1000,
                filter: filterFunc
            }, {
                resetTimerOnWait: true
            });

            confirmationCollector.finally(async () => {
                if (isConfirmed) {
                    await this.transactionService.clearOffer(revokee, offer.id);
                    await this.dmSigneeOfferRevoked(offer, revokee);
                    confirmationMessage.edit(confirmedEmbed);
                } else {
                    confirmationMessage.edit(timedOutEmbed);
                }
            });

            confirmationCollector.start();

            confirmationMessage.react(Unicode.CHECKMARK_GREEN)
                .then(() => {
                    confirmationMessage.react(Unicode.CANCEL);
                });
        }
    }

    @Command("accept :code")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Accept the specified Active Roster offer.",
        documentation: {
            verboseDescription: "Accept an offer to join a team's Active Roster. Accepting one offer will automatically reject any other open offers.",
            args: {
                code: "The transaction code provided in the initial DM. Use `!offers` to view any codes if you have forgotten or lost it."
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
        const offer = await this.transactionService.acceptOffer(player, Number(command.args["code"]));
        if (offer) {
            if (offer.deniedReason) {
                await this.dmSigneeDenied(offer, player);
                await this.dmOffererDenied(offer, player);
            }
            else {
                await this.dmSigneeAccepted(offer, player);
                await this.dmOffererAccepted(offer, player);

                // If there are any other currently open offers, yeet them and inform the offerers
                const offers = await this.transactionService.getAllOffersByPlayer(player);
                for (const o of [...offers]) {
                    await this.dmOffererRejection(o, player);
                    await this.transactionService.clearOffer(player, o.id);
                }
            }
        }
        else {
            await this.dmPlayerOffers(command, player);
        }
    }

    @Command("reject :code")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Reject the specified Active Roster offer.",
        documentation: {
            verboseDescription: "Reject an offer to join a team's Active Roster.",
            args: {
                code: "The transaction code provided in the initial DM. Use `!offers` to view any codes if you have forgotten or lost it."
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
        const offer = await this.transactionService.clearOffer(player, Number(command.args["code"]));
        if (offer) {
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
    


    /**
     * 
     * 
     * 
     * 
     */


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
                        text: player.salary.toPrecision(1),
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
                `Run \`!accept ${offer.id}\` to accept this offer.\nRun \`!reject ${offer.id}\` to reject this offer.\n\nAccepting this offer will deny any other open offers you have.`,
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
                    `${(await Promise.all(offers.map(this.getOfferString))).join("\n\n") + "\n\nRun `!accept [code]` to accept an offer.\nRun `!reject [code]` to deny any offer."}`,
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
