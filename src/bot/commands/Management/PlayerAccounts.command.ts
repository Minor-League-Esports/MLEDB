import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Message, MessageAttachment, MessageEmbed} from "discord.js";
import * as superagent from "superagent";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import {PlayerAccountInput} from "../../../models/db/PlayerAccount/PlayerAccount.inputs";
import {Platform} from "../../../models/db/Enums/Platform";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IReplayFileService, ReplayFileUploadDatas} from "../../../services/ReplayFile/ReplayFileService";
import {IBallchasingService} from "../../../services/Ballchasing/BallchasingService";
import {IPlatformService} from "../../../services/Platform/PlatformService";
import {ILogService} from "../../../services/Log/LogService";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { IPsyonixService } from "../../../services/Psyonix/PsyonixService";
import {BotPrefixes} from "../../../models/db/Enums/BotPrefixes";

export abstract class PlayerAccountsCommand {
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @lazyInject(TYPES.PlatformService) platformService: IPlatformService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.PsyonixService) psyonixService: IPsyonixService;

    async reportWithReplay(command: CommandMessage, embed: MessageEmbed, embedMessage: Message): Promise<PlayerAccountInput> {
        // eslint-disable-next-line no-async-promise-executor
        return new Promise<PlayerAccountInput>(async (resolve) => {
            const author = await this.playerService.getPlayerByDiscordId(command.author.id);


            embed.spliceFields(0, embed.fields.length)
                .setDescription("Please upload a replay on the account you are reporting.\nThis utility will time out in 2 minutes.");

            const collector = new MultiMessageCollectorHelper(command);
            let uploadResult: ReplayFileUploadDatas;
            await embedMessage.edit(embed);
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
                        let results:any;
                        try {
                            results = await this.ballchasingService.getReplayStats(uploadResult.ballchasing.id);
                        }catch(e){
                            if (!(e instanceof Error)) throw e;

                            embed.setTitle("Invalid Replay");
                            embed.setDescription("Please run this command with another replay.");
                            await embedMessage.edit(embed);
                            await this.ls.reportException(e,"Failed to get replay stats for adding an account.");
                            throw e;
                        }
                        if (results && results.hasOwnProperty("blue")
                            && results.hasOwnProperty("orange")) {
                            const players: any[] = [];
                            // Trusting the api quite a bit here...
                            players.push(...results.blue.players);
                            players.push(...results.orange.players);
                            embed.setDescription("I found these players in that replay, please respond with the number next to your name, or cancel if none of these are correct.");
                            players.forEach((player: any, i: number) => embed.addField(player.name ?? "Unknown Account", `**${i}**`));
                            collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
                                if (message.content.match(/^[\d]+$/)) {
                                    const index = Number.parseInt(message.content);
                                    if (message.deletable) {
                                        await message.delete();
                                    }
                                    if (players.length <= index) {
                                        return [CollectorHelperExitStatus.WAIT, "That number doesn't seem to be on the list, please try again"];
                                    } else {
                                        const player = players[index];
                                        if (player.name === undefined) {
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
                                        const platform = this.platformService.resolvePlatform(player.id.platform);
                                        const baseTrackerLink = "https://rocketleague.tracker.network/rocket-league/profile/";
                                        playerAccount.platform = platform;
                                        playerAccount.player = author.id;

                                        let content = "";

                                        switch (platform) {
                                            case Platform.EPIC: {
                                                content = baseTrackerLink + "epic/" + player.name;
                                                playerAccount.tracker = `${baseTrackerLink}epic/${player.name}`;
                                                playerAccount.platformId = player.id.id;
                                                break;
                                            }
                                            case Platform.STEAM: {
                                                content = baseTrackerLink + "steam/" + player.id.id;
                                                playerAccount.tracker = `${baseTrackerLink}steam/${player.id.id}`;
                                                playerAccount.platformId = player.id.id;
                                                break;
                                            }
                                            case Platform.PS4: {
                                                content = baseTrackerLink + "psn/" + player.name;
                                                playerAccount.tracker = `${baseTrackerLink}psn/${player.name}`;
                                                playerAccount.platformId = player.id.id;
                                                break;
                                            }
                                            case Platform.XBOX: {
                                                content = baseTrackerLink + "xbl/" + player.name;
                                                playerAccount.tracker = `${baseTrackerLink}xbl/${player.name}`;
                                                playerAccount.platformId = player.name;
                                                break;
                                            }
                                            default: { //Should not happen
                                                await this.ls.warn(results, "Error reporting an account");
                                                await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                                                return [CollectorHelperExitStatus.DIE];
                                            }
                                        }

                                        const trackerExists = await this.playerAccountService.getPlayerAccountByTrackerLink(content);
                                        if (trackerExists) {
                                            embed.fields = [];
                                            if (command.member?.id && (await this.playerAccountService.getPlayerAccountsByDiscordId(command.member?.id)).find(a => a.tracker.toLowerCase() === content.toLowerCase())){
                                                await embedMessage.edit(embed.setDescription("You have already claimed this account!"));
                                            }
                                            else{
                                                await embedMessage.edit(embed.setDescription("That account has already been claimed!"));
                                            }
                                            
                                            return [CollectorHelperExitStatus.DIE];
                                        }
                                        resolve(playerAccount);
                                        return [CollectorHelperExitStatus.SUCCESS];
                                    }
                                } else {
                                    return [CollectorHelperExitStatus.WAIT, "I'm sorry, I couldn't understand that, please try again."];
                                }
                            });
                            await embedMessage.edit(embed);
                            // Clear this 'finally'
                            collector.finally(async () => {});
                            // Go around again.
                            await collector.start();
                        } else {
                            await this.ls.warn(results, "Error reporting an account");
                            await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                            return [CollectorHelperExitStatus.DIE];
                        }
                    } else {
                        await this.ls.warn("No uploaded result", "Error reporting an account");
                        await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                        return [CollectorHelperExitStatus.DIE];
                    }

                }
            );
            await collector.start();
        });
    }

    async reportWithTracker(command: CommandMessage, embed: MessageEmbed, embedMessage: Message): Promise<PlayerAccountInput> {
        // eslint-disable-next-line no-async-promise-executor
        return new Promise<PlayerAccountInput>(async (resolve) => {
            await embedMessage.edit(embed.setDescription("\"Please reply with the tracker url for your new account. (Times out in 1 minute)\""));
            const collector = new MultiMessageCollectorHelper(command);
            collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
                const account = new PlayerAccountInput();

                let content: string;
                const INVALID_LINK_TUPLE: CollectorHelperFunctionOutput = [CollectorHelperExitStatus.FAIL];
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
                    account.platformId = pathContent[4];
                    content = `https://rocketleague.tracker.network/rocket-league/profile/${pathContent[3]}/${pathContent[4]}`;
                } catch (e) {
                    await embedMessage.edit(embed.setDescription("That does not appear to be a valid rocket league tracker link, please try again"));
                    await message.delete();
                    return INVALID_LINK_TUPLE;
                }

                // Validate Link Uniqueness
                const trackerExists = await this.playerAccountService.getPlayerAccountByTrackerLink(content);
                if (trackerExists) {
                    if (command.member?.id && (await this.playerAccountService.getPlayerAccountsByDiscordId(command.member?.id)).find(a => a.tracker.toLowerCase() === content.toLowerCase())){
                        await embedMessage.edit(embed.setDescription("You have already claimed this tracker link!"));
                        await message.delete();
                    }
                    else{
                        await embedMessage.edit(embed.setDescription("That tracker link has already been claimed!"));
                        await message.delete();
                    }
                    
                    return [CollectorHelperExitStatus.DIE];
                }

                // Validate Link Validity
                // This is probably bad
                const response = await superagent.get(content).catch(() => {
                    return {notFound: true};
                });
                if (response.notFound) {
                    await embedMessage.edit(embed.setDescription("That does not appear to be a valid rocket league tracker link, please try again"));
                    await message.delete();
                    return INVALID_LINK_TUPLE;
                }

                await message.delete();
                const player = await this.playerService.getPlayerByDiscordId(command.author.id);
                let platformID: any; //
                switch (content.split("/")[5]) {
                    case "steam":
                        account.platform = Platform.STEAM;
                        if(isNaN(parseInt(content.split("/")[6]))){
                            await embedMessage.edit(embed.setDescription("You have submitted a tracker account without a steamID64 please use https://steamid.io/ to find your steamID64 and report that tracker instead"));
                            return [CollectorHelperExitStatus.FAIL];
                        } else {
                            platformID = content.split("/")[6];
                        }
                        break;
                    case "xbl":
                        account.platform = Platform.XBOX;
                        platformID = decodeURI(content.split("/")[6]);
                        break;
                    case "psn":
                        account.platform = Platform.PS4;
                        platformID = decodeURI(content.split("/")[6]);
                        break;
                    case "epic":
                        await embedMessage.edit(embed.setDescription("Epic accounts can not be reported via tracker please report via replay file instead"));
                        return [CollectorHelperExitStatus.DIE];
                    default:
                        await embedMessage.edit(embed.setDescription("Could not auto-detect platform, please try again, and message League Ops if this continues."));
                        return [CollectorHelperExitStatus.DIE];
                }
                account.player = player.id;
                account.tracker = content;
                account.platformId = platformID;
                resolve(account);
                return [CollectorHelperExitStatus.SUCCESS];
            }, {
                timeout: 60000
            });
            await collector.start();
        });

    }

    @Command("accounts")
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Get all the accounts you have reported for yourself",
        documentation: {
            verboseDescription: `Get all the accounts (trackers links, https://rocketleague.tracker.network) you have reported for yourself. To report a new account, use ${BotPrefixes.EMILIO}addAccount`,
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("accountLookup", 10)
    )
    @MLECommand()
    async getPlayerAccountHistory(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Account List Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("Viewing your accounts has been disabled as this method no longer works correctly. Please contact Sprocket Support to report an account.","\u200B");
        await command.reply(embed);
    }

    @Command("addAccount")
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Report a new account to League Operations",
        documentation: {
            verboseDescription: "Report a Steam/Xbox/PSN/Epic account to League Operations, using either a tracker link or replay file."
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("addAccount", 30)
    )
    @MLECommand()
    async addPlayerAccount(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Account Self-Reporting Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("Please contact Sprocket Support through the chat bubble on the Sprocket website to report an account.","\u200B");
        await command.reply(embed);
    }
}
