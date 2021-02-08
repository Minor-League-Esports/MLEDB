import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {NotFoundError} from "@mikro-orm/core";
import {PlayerAccount} from "../../../models/db/PlayerAccount/PlayerAccount.type";
import {Player} from "../../../models/db/Player/Player.type";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Message} from "discord.js";
import * as superagent from "superagent";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput, SingleMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import {PlayerAccountInput} from "../../../models/db/PlayerAccount/PlayerAccount.inputs";
import {Platform} from "../../../models/db/Enums/Platform";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";

export abstract class PlayerAccountsCommand {
    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("accounts :mleid")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Get all linked tracker accounts for a player",
        documentation: {
            verboseDescription: "Get all linked tracker accounts for a player",
            args: {
                mleid: "The MLEID of the player to gather tracker accounts for"
            }
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @MLECommand()
    async getPlayerAccountHistory(command: CommandMessage): Promise<void> {
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!accounts [mleid]`");
            return;
        }

        const mleid = command.args["mleid"];
        try {
            let accounts: PlayerAccount[];
            let player: Player;
            if (mleid === "me") {
                accounts = await this.playerAccountService.getPlayerAccountsByDiscordId(command.author.id);
                player = await this.playerService.getPlayerByDiscordId(command.author.id);
            } else {
                accounts = await this.playerAccountService.getPlayerAccountsByMLEID(mleid);
                player = await this.playerService.getPlayerByMLEID(mleid, true);
            }
            await command.reply(`${player.name}'s accounts: \n${accounts.map(a => `${a.platform} | ${a.tracker} | ${a.platformId}`).join("\n")}`);
        } catch (_e) {
            const e: Error = _e;
            if (e instanceof NotFoundError) {
                await command.reply("Invalid MLEID given, did you type it correctly?");
                return;
            }
            throw e;
        }
    }

    @Command("addAccount")
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Add an account to your MLE profile",
        documentation: {
            verboseDescription: "Add a Steam/Xbox/PSN account to your Steam profile to be used for salary calculation",
            args: {
                // TODO Should this command have arguments? Looks like the parsing in the function uses message.content instead of commands, gross
            }
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @MLECommand()
    async addPlayerAccount(command: CommandMessage): Promise<void> {
        await command.reply("Please reply with the tracker url for your new account. (Times out in 10 seconds)");
        const collector = command.channel.createMessageCollector((message: Message): boolean => message.author.id === command.author.id, {time: 10000});

        collector.on("collect", SingleMessageCollectorHelper({
            collector,
            initiator: command
        }, undefined, async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            // TODO: Better sanitization of URLs to prevent canonically identical URLs from being applied to multiple accounts
            let content: string;
            const INVALID_LINK_TUPLE: CollectorHelperFunctionOutput = [CollectorHelperExitStatus.FAIL, "That does not appear to be a valid rocket league tracker link"];
            try {
                const urlContent = new URL(message.content);
                if(urlContent.hostname !== "rocketleague.tracker.network") {
                    return INVALID_LINK_TUPLE;
                }
                const pathContent = urlContent.pathname.split("/");
                if(pathContent[0] !== "" || pathContent[1] !== "rocket-league" || pathContent[2] !== "profile"
                    || (pathContent.length === 6 && pathContent[5] !== "overview")
                    || pathContent.length > 6
                ) {
                    return INVALID_LINK_TUPLE;
                }

                content = `https://rocketleague.tracker.network/rocket-league/profile/${pathContent[3]}/${pathContent[4]}`;

            } catch (e) {
                await command.reply("");
                return INVALID_LINK_TUPLE;
            }

            // Validate Link Uniqueness
            const trackerExists = await this.playerAccountService.getPlayerAccountByTrackerLink(content);
            if (trackerExists) {
                return [CollectorHelperExitStatus.FAIL, "That tracker link has already been claimed!"];
            }

            // Validate Link Validity
            // This is probably bad
            const response = await superagent.get(content).catch(() => {
                return {notFound: true};
            });
            if (response.notFound) {
                return [CollectorHelperExitStatus.FAIL, "That tracker link appears to be invalid!"];
            }

            // At this point, we have a valid url, that is not taken already, so we can need to get confirmation from the player that they know it cannot be removed.
            const confirmationMessage = await message.reply("Adding a new account is permanent, and it cannot be removed. \nPlease be sure you are the sole owner of this account before adding it. If you are sure, react with ✅, if you want to cancel, react with ❌");
            await confirmationMessage.react("✅");
            await confirmationMessage.react("❌");
            const confirmation = (await confirmationMessage.awaitReactions((reaction, user) => (reaction === "✅" || "❌") && user.id === command.author.id, {
                max: 1,
                time: 60000,
                errors: ["time"]
            })).first();
            if (confirmation) {
                if (confirmation.emoji.name === "✅") {
                    const account = new PlayerAccountInput();
                    const player = await this.playerService.getPlayerByDiscordId(command.author.id);
                    switch (content.split("/")[5]) {
                        case "steam":
                            account.platform = Platform.STEAM;
                            break;
                        case "xbl":
                            account.platform = Platform.XBOX;
                            break;
                        case "psn":
                            account.platform = Platform.PS4;
                            break;
                        default:
                            return [CollectorHelperExitStatus.FAIL, "Could not auto-detect platform, please try again, and message League Ops if this continues."];
                    }
                    account.player = player.id;
                    account.tracker = content;
                    await this.playerAccountService.createPlayerAccount(account);
                    await message.reply("Account added! You can run `!accounts me` to confirm.");
                    return [CollectorHelperExitStatus.SUCCESS];
                }
                return [CollectorHelperExitStatus.FAIL, "Canceled."];
            }
            return [CollectorHelperExitStatus.FAIL, "Timed out."];
        }));
    }
}