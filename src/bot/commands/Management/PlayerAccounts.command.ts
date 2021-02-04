import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {NotFoundError} from "@mikro-orm/core";
import {PlayerAccount} from "../../../models/db/PlayerAccount/PlayerAccount.type";
import {Player} from "../../../models/db/Player/Player.type";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Message, MessageAttachment, MessageEmbed} from "discord.js";
import * as superagent from "superagent";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper,
    SingleMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import {PlayerAccountInput} from "../../../models/db/PlayerAccount/PlayerAccount.inputs";
import {Platform} from "../../../models/db/Enums/Platform";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {League} from "../../../models/db/Enums/League";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IReplayFileService, ReplayFileUploadDatas} from "../../../services/ReplayFile/ReplayFileService";
import {IBallchasingService} from "../../../services/Ballchasing/BallchasingService";
import {IPlatformService} from "../../../services/Platform/PlatformService";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";

export abstract class PlayerAccountsCommand {
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @lazyInject(TYPES.PlatformService) platformService: IPlatformService;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;

    async reportPcAccount(command: CommandMessage): Promise<void> {
        const author = await this.playerService.getPlayerByDiscordId(command.author.id);
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN))
            .setThumbnail(await this.brandingService.getMLELogoLink())
            .setTitle("Account Reporting Utility")
            .setDescription("Please upload a replay on the account you are reporting.\nThis utility will time out in 2 minutes.");

        const collector = new MultiMessageCollectorHelper(command);
        let uploadResult: ReplayFileUploadDatas;
        const embedMessage = await command.channel.send(embed);

        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if (message.attachments.size) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                const attachment: MessageAttachment = message.attachments.array()[0];
                const isReplay = attachment.name?.endsWith(".replay");
                if (!isReplay) {
                    if (message.deletable) {
                        await message.delete();
                    }
                    await embedMessage.edit(embed.setDescription("That does not appear to be a valid replay file."));
                    return [CollectorHelperExitStatus.FAIL];
                }
                if (attachment && attachment.name) {
                    await message.react("✅");
                    uploadResult = await this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size);
                    if (message.deletable) {
                        await message.delete();
                    }
                    if (uploadResult.ballchasing.location) {
                        await embedMessage.edit(embed.setDescription("Thank you, please wait while I process this replay."));
                        return [CollectorHelperExitStatus.SUCCESS];
                    } else {
                        await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                        return [CollectorHelperExitStatus.DIE];
                    }
                }
            } else {
                await embedMessage.edit(embed.setDescription("Please attach a replay."));
                return [CollectorHelperExitStatus.FAIL];
            }
            await embedMessage.edit(embed.setDescription("***yeet***"));
            return [CollectorHelperExitStatus.DIE];
        }, {
            collectorTarget: embedMessage,
            timeout: 120000
        }).finally(
            async () => {
                // if we were successful
                if (uploadResult) {
                    const results: any = await this.ballchasingService.getReplayStats(uploadResult.ballchasing.id);
                    if (results && results.hasOwnProperty("blue")
                        && results.hasOwnProperty("orange")) {
                        const players: any[] = [];
                        // Trusting the api quite a bit here...
                        players.push(...results.blue.players);
                        players.push(...results.orange.players);
                        embed.setDescription("I found these players in that replay, please respond with the number next to your name, or cancel if none of these are correct.");
                        players.forEach((player: any, i: number) => embed.addField(player.name ?? "Unknown Account", `**${i}**`, Boolean(i % 3)));
                        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
                            if (message.content.match(/^[\d]+$/)) {
                                const index = Number.parseInt(message.content);
                                if (players.length <= index) {
                                    return [CollectorHelperExitStatus.WAIT, "That number doesn't seem to be on the list, please try again"];
                                } else {
                                    const player = players[index];
                                    if(player.name === undefined) {
                                        return [CollectorHelperExitStatus.FAIL, "You cannot select an account that does not have a valid name."];
                                    }
                                    if (player.fov < 110) {
                                        embed.setFooter("You should consider turning up your FOV...");
                                    } else if (player.car_name !== "Breakout") {
                                        embed.setFooter("You should consider trying the Breakout! Pandas will draft you right away!");
                                    } else if (results.team_size === "4") {
                                        embed.setFooter("Imagine playing chaos...");
                                    }

                                    const playerAccount = new PlayerAccountInput();
                                    playerAccount.platform = this.platformService.resolvePlatform(player.id.platform);
                                    playerAccount.player = author.id;
                                    playerAccount.platformId = player.id.id;
                                    try {
                                        await this.playerAccountService.createPlayerAccount(playerAccount);
                                        await embedMessage.edit(embed.setDescription("Thank you!").spliceFields(0, embed.fields.length));
                                        return [CollectorHelperExitStatus.SUCCESS];
                                    } catch (e) {
                                        await this.dls.error(e);
                                        embed.setDescription("I'm sorry, that account appears to be registered to another player.")
                                            .spliceFields(0, embed.fields.length);
                                        await embedMessage.edit(embed);
                                        return [CollectorHelperExitStatus.DIE];
                                    }
                                }
                            } else {
                                return [CollectorHelperExitStatus.WAIT, "I'm sorry, I couldn't understand that, please try again."];
                            }
                        });
                        await embedMessage.edit(embed);
                        // Clear this 'finally'
                        collector.finally(() => {});
                        // Go around again.
                        collector.start();
                    } else {
                        await this.dls.warn(results, "Error reporting an account");
                        await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                        return [CollectorHelperExitStatus.DIE];
                    }
                }
            }
        );
        collector.start();
    }

    async reportConsoleAccount(command: CommandMessage): Promise<void> {
        // TODO: Rewrite this to use up to date utilities
        await command.reply("Please reply with the tracker url for your new account. (Times out in 10 seconds)");
        const collector = command.channel.createMessageCollector((message: Message): boolean => message.author.id === command.author.id, {time: 10000});

        collector.on("collect", SingleMessageCollectorHelper({
            collector,
            initiator: command
        }, undefined, async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            let content: string;
            const INVALID_LINK_TUPLE: CollectorHelperFunctionOutput = [CollectorHelperExitStatus.FAIL, "That does not appear to be a valid rocket league tracker link"];
            try {
                const urlContent = new URL(message.content);
                if (urlContent.hostname !== "rocketleague.tracker.network") {
                    return INVALID_LINK_TUPLE;
                }
                const pathContent = urlContent.pathname.split("/");
                if (pathContent[0] !== "" || pathContent[1] !== "rocket-league" || pathContent[2] !== "profile"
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

    @Command("accounts :mleid")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Get all linked tracker accounts for a player",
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
        description: "Report a new account to League Operations",
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @MLECommand()
    async addPlayerAccount(command: CommandMessage): Promise<void> {
        await command.reply("Are you reporting with a `tracker` or a `replay`?");
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            const content = message.content.toLowerCase();
            switch (content) {
                case "replay": {
                    await this.reportPcAccount(command);
                    break;
                }
                case "tracker": {
                    await this.reportConsoleAccount(command);
                    break;
                }
                default: {
                    return [CollectorHelperExitStatus.FAIL, "Please reply with `tracker` or `replay`."];
                }
            }
            return [CollectorHelperExitStatus.SUCCESS];
        }).start();
    }
}