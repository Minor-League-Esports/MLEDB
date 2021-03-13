import {Client, Command, CommandMessage, Guard} from "@typeit/discord";
import { MessageReaction } from "discord.js";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {FranchiseStaff, positionToString} from "../../../models/db/Enums/FranchiseStaff";
import {League} from "../../../models/db/Enums/League";
import {Mode} from "../../../models/db/Enums/Mode";
import {Role as Slot} from "../../../models/db/Enums/Role";
import { Unicode } from "../../../models/db/Enums/Unicode";
import {Player} from "../../../models/db/Player/Player.type";
import {Team} from "../../../models/db/Team/Team.type";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ITeamManagementService} from "../../../services/Team/TeamManagementService";
import {ITeamService} from "../../../services/Team/TeamService";
import {ITransactionOffer, ITransactionService} from "../../../services/Transaction/TransactionService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { CollectorFilterFunction, CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class TransactionsCommand {
    @lazyInject(TYPES.BrandingService) bs: IBrandingService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.TeamService) ts: ITeamService;
    @lazyInject(TYPES.TeamManagementService) tms: ITeamManagementService;
    @lazyInject(TYPES.TransactionService) transactionService: ITransactionService;
    
    @Command("assign :team :position :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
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
        const [team, position, player] = await Promise.all([
            this.ts.resolveTeam(command.args["team"]),
            this.dhs.resolvePosition(command.args["position"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if ([team, position, player].some(e => !e)) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out some combination of your team / position / mention arguments.")
            );
            return;
        }

        // Assign the position, ignoring potential undefineds because we already checked
        // TODO: Why the fuck did we make a DOUBLES and STANDARD AGM split.
        // TODO: Why the fuck are captains tied to league.
        switch (position) {
            case FranchiseStaff.FRANCHISE_MANAGER:
                await this.tms.assignFranchiseManager(team as Team, player);
                break;
            case FranchiseStaff.GENERAL_MANAGER:
                await this.tms.assignGeneralManager(team as Team, player);
                break;
            case FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                await this.tms.assignAssistantGeneralManager(team as Team, Mode.DOUBLES, player);
                break;
            case FranchiseStaff.CAPTAIN:
                await this.tms.assignCaptain(team as Team, player?.league as League, player);
                break;
        }

        // Inform the user of the success.
        await this.dhs.safeDm(
            command.author,
            await this.des.getGenericEmbed(`${player?.name} is now a ${await this.bs.toProperCase(positionToString(position as FranchiseStaff))} for the ${team?.name}.`)
        );
    }

    @Command("sign :team :slot :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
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
        const [team, slot, player] = await Promise.all([
            this.ts.resolveTeam(command.args["team"]),
            this.dhs.resolveSlot(command.args["slot"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if ([team, slot, player].some(e => !e)) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out some combination of your team / slot / mention arguments.")
            );
            return;
        }

        // Ignore undefined because we already checked
        const errors = await this.transactionService.verifyTransaction("LO", player as Player, team as Team);
        if (errors) {
            await this.dls.debug("Error while LO signing player.");
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Internal error while attempting to sign player.", errors.join("\n"))
            );
        }
        else {
            // Ignore undefined because we already checked
            await this.transactionService.signPlayer(player as Player, team as Team, slot as Slot);

            // Inform the user of the success.
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(`${player?.name} is now ${await this.bs.roleSyntax(slot as Slot)} for the ${team?.name}.`)
            );
        }
    }

    // @Command("appoint :position :mention")
    // @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
    // @MLECommand()
    // async appoint(command: CommandMessage): Promise<void> {
    //     /*
    //     Appoint somebody to a franchise position that is lower than your own. 
    //     */
    // }

    @Command("offer :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @MLECommand()
    async offer(command: CommandMessage): Promise<void> {
        /*
        Create a new offer.
        Verify that the offer is valid, and then post the offer.
        */

        // Parse all the needed args using helper functions
        const offerer = await this.ps.getPlayerByDiscordId(command.author.id, true);
        const signee = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"]);
        if (!signee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you're trying to offer a position.")
            );
            return;
        }

        const offer = await this.transactionService.makeOffer(offerer, signee, offerer.team);
        if (offer.deniedReason) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "You are unable to sign this player.",
                    offer.deniedReason.join("\n"),
                    signee.league
                ));
        }
        else {
            await this.dhs.safeDm(
                await this.discordClient.users.fetch(signee.discordId),
                await this.des.getGenericEmbed(
                    `You have been offered an Active Roster position from the ${offer.team}.`,
                    `Run \`!accept ${offer.id}\` to accept this offer.\nRun \`!reject ${offer.id}\` to reject this offer.\n\nAccepting this offer will deny any other open offers you have.`,
                    signee.league
                )
            );
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Offer made.")
            );
        }
    }

    @Command("release :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @MLECommand()
    async release(command: CommandMessage): Promise<void> {
        /*
        Release a player.
        */

        const author = await this.ps.getPlayerByDiscordId(command.author.id);
        const team = await this.ts.getTeamByDiscordId(command.author.id);
        const releasee = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"]);
        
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
        console.log(authorPosition);
        console.log(releaseePosition);
        if (authorPosition > releaseePosition) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Release Failed", "You cannot release a player with a higher team staff position than yourself.")
            );
            return;
        }

        // Confirm
        const confirmationEmbed = await this.des.getGenericEmbed("Confirm Release", `Please confirm you wish to release <@${releasee.discordId}>, or cancel if you don't.`);
        const timedOutEmbed = await this.des.getGenericEmbed("Release Timed Out", "Confirmation timed out, please use !release again.");
        const cancelledEmbed = await this.des.getGenericEmbed("Release Cancelled", `You cancelled releasing <@${releasee.discordId}.`);
        const confirmedEmbed = await this.des.getGenericEmbed("Player Released", `<@${releasee.discordId}> has been released from your team.`);

        const safeDmResponse = await this.dhs.safeDm(
            command.author,
            confirmationEmbed
        );
        if (!safeDmResponse.success || !safeDmResponse.message) throw new Error(`Could not send confirmation safeDm to ${command.author} when trying to release a player.`);
        const confirmationMessage = safeDmResponse.message;

        const confirmationCollector = new MultiMessageCollectorHelper(command);

        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            console.log("Reaction: ", reaction.emoji.name);
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.CANCEL:
                    confirmationMessage.edit(cancelledEmbed);
                    confirmationMessage.reactions.removeAll();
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
            confirmationMessage.reactions.removeAll();
        });

        confirmationCollector.start();

        confirmationMessage.react(Unicode.CHECKMARK_GREEN)
            .then(() => {
                confirmationMessage.react(Unicode.CANCEL);
            });
    }

    @Command("accept :code")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @MLECommand()
    async accept(command: CommandMessage): Promise<void> {
        /*
        Accept a currently open transaction.
        Deny any other open transactions.
        */
        
        const player = await this.ps.getPlayerByDiscordId(command.author.id, ["team"]);
        if (!command.args["code"] || isNaN(command.args["code"])) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You must provide a valid transaction code.")
            );
            return;
        }

        // If fail to hit an offer, send them a DM listing their offers, or saying they have none. 
        // Otherwise, process the command.
        const offer = await this.transactionService.acceptOffer(player, Number(command.args["code"]));
        if (!offer) {
            await this.dmPlayerOffers(command, player);
            return;
        }
        else {
            // if we're at thsi point, this offer needs to be cleared
            await this.transactionService.clearOffer(player, offer.id);
            
            if (offer.deniedReason) {
                await this.dmSigneeDenied(offer, player);
                await this.dmOffererDenied(offer, player);
            }
            else {
                await this.dmSigneeAccepted(offer, player);
                await this.dmOffererAccepted(offer, player);

                // If there are any other currently open offers, yeet them and inform the offerers
                const offers = await this.transactionService.getAllOffers(player);
                for (const o of [...offers]) {
                    await this.dmOffererRejection(o, player);
                    await this.transactionService.clearOffer(player, o.id);
                }
            }
        }
    }

    @Command("reject :code")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @MLECommand()
    async reject(command: CommandMessage): Promise<void> {
        /*
        Deny a currently open transaction.
        */

        const player = await this.ps.getPlayerByDiscordId(command.author.id);
        if (!command.args["code"] || isNaN(command.args["code"])) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You must provide a valid transaction code.")
            );
            return;
        }

        // If fail to hit an offer, send them a DM listing their offers, or saying they have none. 
        // Otherwise, process the command.
        const offer = await this.transactionService.clearOffer(player, Number(command.args["code"]));
        if (!offer) {
            await this.dmPlayerOffers(command, player);
        }
        else {
            await this.dmSigneeRejection(offer, player);
            await this.dmOffererRejection(offer, player);
        }
    }

    async dmSigneeAccepted(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `You are now an Active Roster player for the ${offer.team}.`,
                undefined,
                player.league
            )
        );
    }

    async dmOffererAccepted(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
            await this.des.getGenericEmbed(
                `${player.name} has ACCEPTED your Active Roster offer.`,
                undefined,
                player.league
            )
        );
    }

    async dmSigneeRejection(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `You have REJECTED an Active Roster position on the ${offer.team}.`,
                undefined,
                player.league
            )
        );
    }

    async dmOffererRejection(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
            await this.des.getGenericEmbed(
                `${player.name} has REJECTED your Active Roster offer.`,
                undefined,
                player.league
            )
        );
    }

    async dmSigneeDenied(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch(player.discordId),
            await this.des.getGenericEmbed(
                `You are unable to accept an offer from the ${offer.team} for the following reasons.`,
                offer.deniedReason?.join("\n"),
                player.league
            )
        );
    }

    async dmOffererDenied(offer: ITransactionOffer, player: Player): Promise<void> {
        await this.dhs.safeDm(
            await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
            await this.des.getGenericEmbed(
                `${player.name} was unable to accept your Active Roster offer for the following reasons.`,
                offer.deniedReason?.join("\n"),
                player.league
            )
        );
    }

    async dmPlayerOffers(command: CommandMessage, player: Player): Promise<void> {
        const offers = await this.transactionService.getAllOffers(player);
        if (!offers.length) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "You do not have any open offers.",
                    undefined,
                    player.league
                )
            );
        }
        else {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "You did not provide a valid transaction code.\nHere is a list of your open Active Roster offers.",
                    `${offers
                        .map(e => `\`CODE: ${e.id.toString().padStart(5)}\` **${e.team}** *made at ${e.date}*`)
                        .join("\n\n") + "\n\nRun `!accept [code]` to accept an offer.\nRun `!reject [code]` to deny any offer."}`,
                    player.league
                )
            );
        }
    }
}
