import {Client, Command, CommandMessage, Guard} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {FranchiseStaff, positionToString} from "../../../models/db/Enums/FranchiseStaff";
import {League} from "../../../models/db/Enums/League";
import {Mode} from "../../../models/db/Enums/Mode";
import {Role as Slot} from "../../../models/db/Enums/Role";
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
import {ITransactionService} from "../../../services/Transaction/TransactionService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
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
    @Guard(AuthenticationGuard(AuthenticationTier.LO))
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
    @Guard(AuthenticationGuard(AuthenticationTier.LO))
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
    @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
    @MLECommand()
    async offer(command: CommandMessage): Promise<void> {
        /*
        Create a new offer.
        Verify that the offer is valid, and then post the offer.
        */

        // Parse all the needed args using helper functions
        const player = await this.ps.getPlayerByDiscordId(command.author.id, true);
        const signee = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"]);
        if (!signee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you're trying to offer a position.")
            );
            return;
        }

        const offer = await this.transactionService.makeOffer(player, signee, player.team);
        if (offer.deniedReason?.length) {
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
    @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
    @MLECommand()
    async release(command: CommandMessage): Promise<void> {
        /*
        Release a player.
        */

        // Parse all the needed args using helper functions
        // const player = await this.ps.getPlayerByDiscordId(command.author.id, true);
        const signee = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"]);
        if (!signee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you're trying to release.")
            );
            return;
        }
        else {
            await this.transactionService.releasePlayer(signee);
        }
    }

    @Command("accept :code")
    @Guard(AuthenticationGuard(AuthenticationTier.PLAYER))
    @MLECommand()
    async accept(command: CommandMessage): Promise<void> {
        /*
        Accept a currently open transaction.
        Deny any other open transactions.
        */
        
        const player = await this.ps.getPlayerByDiscordId(command.author.id);
        if (!command.args["code"] || isNaN(command.args["code"])) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("You must provide a valid transaction code.")
            );
            return;
        }

        const offer = await this.transactionService.acceptOffer(player, Number(command.args["code"]));
        if (offer) {
            // if we're at thsi point, this offer needs to be cleared
            await this.transactionService.clearOffer(player, offer.id);
            
            if (offer.deniedReason?.length) {
                // If the offer failed, inform the player.
                await this.dhs.safeDm(
                    await this.discordClient.users.fetch(player.discordId),
                    await this.des.getGenericEmbed(
                        `You are unable to accept an offer from the ${offer.team} for the following reasons.`,
                        offer.deniedReason.join("\n"),
                        player.league
                    )
                );
                // Then inform the offerer
                await this.dhs.safeDm(
                    await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
                    await this.des.getGenericEmbed(
                        `Your Active Roster offer to ${player.name} was rejected for the following reasons.`,
                        offer.deniedReason.join("\n"),
                        player.league
                    )
                );
            }
            else {
                // If we succeeded, inform the player.
                await this.dhs.safeDm(
                    command.author,
                    await this.des.getGenericEmbed(
                        `You are now an Active Roster player for the ${offer.team}.`,
                        undefined,
                        player.league
                    )
                );
                // Then inform the offerer
                await this.dhs.safeDm(
                    await this.discordClient.users.fetch((await this.ps.getPlayerById(offer.offerer)).discordId),
                    await this.des.getGenericEmbed(
                        `Your Active Roster offer to ${player.name} was accepted.`,
                        undefined,
                        player.league
                    )
                );

                // If there are any other currently open offers, yeet them and inform the offerers
                const offers = await this.transactionService.getAllOffers(player);
                for (const o of [...offers]) {
                    await this.dhs.safeDm(
                        await this.discordClient.users.fetch((await this.ps.getPlayerById(o.offerer)).discordId),
                        await this.des.getGenericEmbed(
                            `Your Active Roster offer to ${player.name} was rejected by ${player.name}.`,
                            undefined,
                            player.league
                        )
                    );
                    await this.transactionService.clearOffer(player, o.id);
                }
            }
        }
    }

    @Command("reject :code")
    @Guard(AuthenticationGuard(AuthenticationTier.PLAYER))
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

        const offer = await this.transactionService.clearOffer(player, Number(command.args["code"]));
        if (offer) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    `You have rejected an Active Roster position on the ${offer.team}.`,
                    undefined,
                    player.league
                )
            );
        }
    }
}
