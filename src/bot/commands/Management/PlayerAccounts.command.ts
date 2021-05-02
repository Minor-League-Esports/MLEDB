import { IPlayerAccountService } from "../../../services/Player/PlayerAccountService";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { NotFoundError } from "@mikro-orm/core";
import { IPlayerService } from "../../../services/Player/PlayerService";
import {
    Message,
    MessageAttachment,
    MessageEmbed,
    MessageReaction,
    User,
} from "discord.js";
import * as superagent from "superagent";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    CollectorType,
    MultiMessageCollectorHelper,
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
import {ILogService} from "../../../services/Log/LogService";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { Unicode } from "../../../models/db/Enums/Unicode";
import { IPsyonixService } from "../../../services/Psyonix/PsyonixService";
import { BotPrefixes } from "../../../models/db/Enums/BotPrefixes";

export abstract class PlayerAccountsCommand {
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.PlayerAccountService)
    playerAccountService: IPlayerAccountService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @lazyInject(TYPES.PlatformService) platformService: IPlatformService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.PsyonixService) psyonixService: IPsyonixService;

    async reportWithReplay(
        command: CommandMessage,
        embed: MessageEmbed,
        embedMessage: Message
    ): Promise<PlayerAccountInput> {
        // eslint-disable-next-line no-async-promise-executor
        return new Promise<PlayerAccountInput>(async (resolve) => {
            const author = await this.playerService.getPlayerByDiscordId(
                command.author.id
            );

            embed
                .spliceFields(0, embed.fields.length)
                .setDescription(
                    "Please upload a replay on the account you are reporting.\nThis utility will time out in 2 minutes."
                );

            const collector = new MultiMessageCollectorHelper(command);
            let uploadResult: ReplayFileUploadDatas;
            await embedMessage.edit(embed);
            collector
                .add(
                    async (message: Message): Promise<CollectorHelperFunctionOutput> => {
                        if (message.attachments.size) {
                            const directory =
                                process.env.NODE_ENV === "production" ? "prod" : "dev";
                            const attachment: MessageAttachment = message.attachments.array()[0];
                            const isReplay = attachment.name?.endsWith(".replay");
                            if (!isReplay) {
                                if (message.deletable) {
                                    await message.delete();
                                }
                                await embedMessage.edit(
                                    embed.setDescription(
                                        "That does not appear to be a valid replay file."
                                    )
                                );
                                return [CollectorHelperExitStatus.FAIL];
                            }
                            if (attachment && attachment.name) {
                                await message.react("✅");
                                uploadResult = await this.replayFileService.uploadReplayFile(
                                    attachment.url,
                                    directory,
                                    attachment.name,
                                    attachment.size
                                );
                                if (message.deletable) {
                                    await message.delete();
                                }
                                if (uploadResult.ballchasing.location) {
                                    await embedMessage.edit(
                                        embed.setDescription(
                                            "Thank you, please wait while I process this replay."
                                        )
                                    );
                                    return [CollectorHelperExitStatus.SUCCESS];
                                } else {
                                    await embedMessage.edit(
                                        embed.setDescription(
                                            "I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"
                                        )
                                    );
                                    return [CollectorHelperExitStatus.DIE];
                                }
                            }
                        } else {
                            await embedMessage.edit(
                                embed.setDescription("Please attach a replay.")
                            );
                            return [CollectorHelperExitStatus.FAIL];
                        }
                        await embedMessage.edit(embed.setDescription("***yeet***"));
                        return [CollectorHelperExitStatus.DIE];
                    },
                    {
                        collectorTarget: embedMessage,
                        timeout: 120000,
                    }
                )
                .finally(async () => {
                    // if we were successful
                    if (uploadResult) {
                        let results: any;
                        try {
                            results = await this.ballchasingService.getReplayStats(
                                uploadResult.ballchasing.id
                            );
                        } catch (e) {
                            embed.setTitle("Invalid Replay");
                            embed.setDescription(
                                "Please run this command with another replay."
                            );
                            await embedMessage.edit(embed);
                            await this.ls.reportException(e,"Failed to get replay stats for adding an account.");
                            throw new Error(e);
                        }
                        if (
                            results &&
                            results.hasOwnProperty("blue") &&
                            results.hasOwnProperty("orange")
                        ) {
                            const players: any[] = [];
                            // Trusting the api quite a bit here...
                            players.push(...results.blue.players);
                            players.push(...results.orange.players);
                            embed.setDescription(
                                "I found these players in that replay, please respond with the number next to your name, or cancel if none of these are correct."
                            );
                            players.forEach((player: any, i: number) =>
                                embed.addField(player.name ?? "Unknown Account", `**${i}**`)
                            );
                            collector.add(
                                async (
                                    message: Message
                                ): Promise<CollectorHelperFunctionOutput> => {
                                    if (message.content.match(/^[\d]+$/)) {
                                        const index = Number.parseInt(message.content);
                                        if (message.deletable) {
                                            await message.delete();
                                        }
                                        if (players.length <= index) {
                                            return [
                                                CollectorHelperExitStatus.WAIT,
                                                "That number doesn't seem to be on the list, please try again",
                                            ];
                                        } else {
                                            const player = players[index];
                                            if (player.name === undefined) {
                                                return [
                                                    CollectorHelperExitStatus.FAIL,
                                                    "You cannot select an account that does not have a valid name.",
                                                ];
                                            }
                                            if (player.fov < 110) {
                                                embed.setFooter(
                                                    "You should consider turning up your FOV..."
                                                );
                                            } else if (player.car_name !== "Breakout") {
                                                embed.setFooter(
                                                    "You should consider trying the Breakout! Pandas will draft you right away!"
                                                );
                                            } else if (results.team_size === "4") {
                                                embed.setFooter("Imagine playing chaos...");
                                            }

                                            const playerAccount = new PlayerAccountInput();
                                            const platform = this.platformService.resolvePlatform(
                                                player.id.platform
                                            );
                                            const baseTrackerLink =
                                                "https://rocketleague.tracker.network/rocket-league/profile/";
                                            playerAccount.platform = platform;
                                            playerAccount.player = author.id;

                                            switch (platform) {
                                                case Platform.EPIC: {
                                                    playerAccount.tracker = `[${baseTrackerLink}epic/${player.name}](${baseTrackerLink}epic/${player.name})`;
                                                    playerAccount.platformId = player.id.id;
                                                    break;
                                                }
                                                case Platform.STEAM: {
                                                    playerAccount.tracker = `[${baseTrackerLink}steam/${player.name}](${baseTrackerLink}steam/${player.name})`;
                                                    playerAccount.platformId = player.id.id;
                                                    break;
                                                }
                                                case Platform.PS4: {
                                                    playerAccount.tracker = `[${baseTrackerLink}psn/${player.name}](${baseTrackerLink}psn/${player.name})`;
                                                    playerAccount.platformId = player.id.id;
                                                    break;
                                                }
                                                case Platform.XBOX: {
                                                    playerAccount.tracker = `[${baseTrackerLink}xbl/${player.name}](${baseTrackerLink}xbl/${player.name})`;
                                                    playerAccount.platformId = player.name;
                                                    break;
                                                }
                                                default: {
                                                    //Should not happen
                                                    await this.dls.warn(
                                                        results,
                                                        "Error reporting an account"
                                                    );
                                                    await embedMessage.edit(
                                                        embed.setDescription(
                                                            "I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"
                                                        )
                                                    );
                                                    return [CollectorHelperExitStatus.DIE];
                                                }
                                            }
                                            resolve(playerAccount);
                                            return [CollectorHelperExitStatus.SUCCESS];
                                        }
                                    } else {
                                        return [
                                            CollectorHelperExitStatus.WAIT,
                                            "I'm sorry, I couldn't understand that, please try again.",
                                        ];
                                    }
                                }
                            );
                            await embedMessage.edit(embed);
                            // Clear this 'finally'
                            collector.finally(async () => { });
                            // Go around again.
                            await collector.start();
                        } else {
                            await this.dls.warn(results, "Error reporting an account");
                            await embedMessage.edit(
                                embed.setDescription(
                                    "I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"
                                )
                            );
                            return [CollectorHelperExitStatus.DIE];
                        }
                    } else {
                        await this.dls.warn(
                            "No uploaded result",
                            "Error reporting an account"
                        );
                        await embedMessage.edit(
                            embed.setDescription(
                                "I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"
                            )
                        );
                        return [CollectorHelperExitStatus.DIE];
                    }
                });
            await collector.start();
        });
    }

    async reportWithTracker(
        command: CommandMessage,
        embed: MessageEmbed,
        embedMessage: Message
    ): Promise<PlayerAccountInput> {
        // eslint-disable-next-line no-async-promise-executor
        return new Promise<PlayerAccountInput>(async (resolve) => {
            await embedMessage.edit(
                embed.setDescription(
                    "Please reply with the tracker url for your new account. (Times out in 1 minute)"
                )
            );
            const collector = new MultiMessageCollectorHelper(command);
            collector.add(
                async (message: Message): Promise<CollectorHelperFunctionOutput> => {
                    const account = new PlayerAccountInput();

                    let content: string;
                    const INVALID_LINK_TUPLE: CollectorHelperFunctionOutput = [
                        CollectorHelperExitStatus.FAIL,
                    ];
                    try {
                        const urlContent = new URL(message.content);
                        if (urlContent.hostname !== "rocketleague.tracker.network") {
                            return INVALID_LINK_TUPLE;
                        }
                        const pathContent = urlContent.pathname.split("/");
                        if (
                            pathContent[0] !== "" ||
                            pathContent[1] !== "rocket-league" ||
                            pathContent[2] !== "profile" ||
                            (pathContent.length === 6 && pathContent[5] !== "overview") ||
                            pathContent.length > 6
                        ) {
                            return INVALID_LINK_TUPLE;
                        }
                        account.platformId = pathContent[4];
                        content = `https://rocketleague.tracker.network/rocket-league/profile/${pathContent[3]}/${pathContent[4]}`;
                    } catch (e) {
                        await embedMessage.edit(
                            embed.setDescription(
                                "That does not appear to be a valid rocket league tracker link, please try again"
                            )
                        );
                        await message.delete();
                        return INVALID_LINK_TUPLE;
                    }

                    // Validate Link Uniqueness
                    const trackerExists = await this.playerAccountService.getPlayerAccountByTrackerLink(
                        content
                    );
                    if (trackerExists) {
                        await embedMessage.edit(
                            embed.setDescription(
                                "That tracker link has already been claimed!"
                            )
                        );
                        await message.delete();
                        return [CollectorHelperExitStatus.DIE];
                    }

                    // Validate Link Validity
                    // This is probably bad
                    const response = await superagent.get(content).catch(() => {
                        return { notFound: true };
                    });
                    if (response.notFound) {
                        await embedMessage.edit(
                            embed.setDescription(
                                "That does not appear to be a valid rocket league tracker link, please try again"
                            )
                        );
                        await message.delete();
                        return INVALID_LINK_TUPLE;
                    }

                    await message.delete();
                    const player = await this.playerService.getPlayerByDiscordId(
                        command.author.id
                    );
                    let platformID: any; //
                    switch (content.split("/")[5]) {
                        case "steam":
                            account.platform = Platform.STEAM;
                            if (isNaN(parseInt(content.split("/")[6]))) {
                                await embedMessage.edit(
                                    embed.setDescription(
                                        "You have submitted a tracker account without a steamID64 please use https://steamid.io/ to find your steamID64 and report that tracker instead"
                                    )
                                );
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
                            await embedMessage.edit(
                                embed.setDescription(
                                    "Epic accounts can not be reported via tracker please report via replay file instead"
                                )
                            );
                            return [CollectorHelperExitStatus.DIE];
                        default:
                            await embedMessage.edit(
                                embed.setDescription(
                                    "Could not auto-detect platform, please try again, and message League Ops if this continues."
                                )
                            );
                            return [CollectorHelperExitStatus.DIE];
                    }
                    account.player = player.id;
                    account.tracker = content;
                    account.platformId = platformID;
                    resolve(account);
                    return [CollectorHelperExitStatus.SUCCESS];
                },
                {
                    timeout: 60000,
                }
            );
            await collector.start();
        });
    }

    async reportWithTrackerArgs(
        command: CommandMessage,
        embed: MessageEmbed,
        embedMessage: Message
    ): Promise<PlayerAccountInput> {
        return new Promise<PlayerAccountInput>(async (resolve) => {
            const account = new PlayerAccountInput();
            const link = command.args["link"];
            let content: string;

            try {
                const urlContent = new URL(link);
                if (urlContent.hostname !== "rocketleague.tracker.network") {
                    return;
                }
                const pathContent = urlContent.pathname.split("/");
                if (
                    pathContent[0] !== "" ||
                    pathContent[1] !== "rocket-league" ||
                    pathContent[2] !== "profile" ||
                    (pathContent.length === 6 && pathContent[5] !== "overview") ||
                    pathContent.length > 6
                ) {
                    return;
                }
                account.platformId = pathContent[4];
                content = `https://rocketleague.tracker.network/rocket-league/profile/${pathContent[3]}/${pathContent[4]}`;
            } catch (e) {
                await embedMessage.edit(
                    embed.setDescription(
                        "That does not appear to be a valid rocket league tracker link, please try again"
                    )
                );
                await command.delete();
                return;
            }

            // Validate Link Uniqueness
            const trackerExists = await this.playerAccountService.getPlayerAccountByTrackerLink(
                content
            );
            if (trackerExists) {
                await embedMessage.edit(
                    embed.setDescription("That tracker link has already been claimed!")
                );
                await command.delete();
                return;
            }

            // Validate Link Validity
            // This is probably bad
            const response = await superagent.get(content).catch(() => {
                return { notFound: true };
            });
            if (response.notFound) {
                await embedMessage.edit(
                    embed.setDescription(
                        "That does not appear to be a valid rocket league tracker link, please try again"
                    )
                );
                await command.delete();
                return;
            }

            await command.delete();
            const player = await this.playerService.getPlayerByDiscordId(
                command.author.id
            );
            let platformID: any;

            switch (content.split("/")[5]) {
                case "steam":
                    account.platform = Platform.STEAM;
                    if (isNaN(parseInt(content.split("/")[6]))) {
                        await embedMessage.edit(
                            embed.setDescription(
                                "You have submitted a tracker account without a steamID64 please use https://steamid.io/ to find your steamID64 and report that tracker instead"
                            )
                        );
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
                    await embedMessage.edit(
                        embed.setDescription(
                            "Epic accounts can not be reported via tracker please report via replay file instead"
                        )
                    );
                    return [CollectorHelperExitStatus.DIE];
                default:
                    await embedMessage.edit(
                        embed.setDescription(
                            "Could not auto-detect platform, please try again, and message League Ops if this continues."
                        )
                    );
                    return [CollectorHelperExitStatus.DIE];
            }
            account.player = player.id;
            account.tracker = content;
            account.platformId = platformID;
            resolve(account);
            return;
        });
    }

    async reportWithReplayAttachment(command: CommandMessage, embed: MessageEmbed, embedMessage: Message, collector: MultiMessageCollectorHelper): Promise<PlayerAccountInput> {
        return new Promise<PlayerAccountInput>(async (resolve) => {
            const author = await this.playerService.getPlayerByDiscordId(
                command.author.id
            );
            let uploadResult: ReplayFileUploadDatas;
            const directory =
                process.env.NODE_ENV === "production" ? "prod" : "dev";
            const attachment: MessageAttachment = command.attachments.array()[0];
            const isReplay = attachment.name?.endsWith(".replay");
            if (!isReplay) {
                if (command.deletable) {
                    await command.delete();
                }
                await embedMessage.edit(
                    embed.setDescription(
                        "That does not appear to be a valid replay file."
                    )
                );
                return [CollectorHelperExitStatus.FAIL];
            }
            if (attachment && attachment.name) {
                await command.react("✅");
                uploadResult = await this.replayFileService.uploadReplayFile(
                    attachment.url,
                    directory,
                    attachment.name,
                    attachment.size
                );
                if (command.deletable) {
                    await command.delete();
                }

                // Here
                if (uploadResult) {
                    let results: any;
                    try {
                        results = await this.ballchasingService.getReplayStats(
                            uploadResult.ballchasing.id
                        );
                    } catch (e) {
                        embed.setTitle("Invalid Replay");
                        embed.setDescription(
                            "Please run this command with another replay."
                        );
                        await embedMessage.edit(embed);
                        await this.dls.reportException(
                            e,
                            "Failed to get replay stats for adding an account."
                        );
                        throw new Error(e);
                    }
                    if (
                        results &&
                        results.hasOwnProperty("blue") &&
                        results.hasOwnProperty("orange")
                    ) {
                        const players: any[] = [];
                        // Trusting the api quite a bit here...
                        players.push(...results.blue.players);
                        players.push(...results.orange.players);
                        embed.setDescription(
                            "I found these players in that replay, please respond with the number next to your name, or cancel if none of these are correct."
                        );
                        players.forEach((player: any, i: number) =>
                            embed.addField(player.name ?? "Unknown Account", `**${i}**`)
                        );
                        collector.add(
                            async (
                                message: Message
                            ): Promise<CollectorHelperFunctionOutput> => {
                                if (message.content.match(/^[\d]+$/)) {
                                    const index = Number.parseInt(message.content);
                                    if (message.deletable) {
                                        await message.delete();
                                    }
                                    if (players.length <= index) {
                                        return [
                                            CollectorHelperExitStatus.WAIT,
                                            "That number doesn't seem to be on the list, please try again",
                                        ];
                                    } else {
                                        const player = players[index];
                                        if (player.name === undefined) {
                                            return [
                                                CollectorHelperExitStatus.FAIL,
                                                "You cannot select an account that does not have a valid name.",
                                            ];
                                        }
                                        if (player.fov < 110) {
                                            embed.setFooter(
                                                "You should consider turning up your FOV..."
                                            );
                                        } else if (player.car_name !== "Breakout") {
                                            embed.setFooter(
                                                "You should consider trying the Breakout! Pandas will draft you right away!"
                                            );
                                        } else if (results.team_size === "4") {
                                            embed.setFooter("Imagine playing chaos...");
                                        }

                                        const playerAccount = new PlayerAccountInput();
                                        const platform = this.platformService.resolvePlatform(
                                            player.id.platform
                                        );
                                        const baseTrackerLink =
                                            "https://rocketleague.tracker.network/rocket-league/profile/";
                                        playerAccount.platform = platform;
                                        playerAccount.player = author.id;

                                        let content = "";

                                        switch (platform) {
                                            case Platform.EPIC: {
                                                content = baseTrackerLink + "epic/" + player.name;
                                                playerAccount.tracker = `[${baseTrackerLink}epic/${player.name}](${baseTrackerLink}epic/${player.name})`;
                                                playerAccount.platformId = player.id.id;
                                                break;
                                            }
                                            case Platform.STEAM: {
                                                content = baseTrackerLink + "steam/" + player.id.id;
                                                playerAccount.tracker = `[${baseTrackerLink}steam/${player.id.id}](${baseTrackerLink}steam/${player.id.id})`;
                                                playerAccount.platformId = player.id.id;
                                                break;
                                            }
                                            case Platform.PS4: {
                                                content = baseTrackerLink + "psn/" + player.name;
                                                playerAccount.tracker = `[${baseTrackerLink}psn/${player.name}](${baseTrackerLink}psn/${player.name})`;
                                                playerAccount.platformId = player.id.id;
                                                break;
                                            }
                                            case Platform.XBOX: {
                                                content = baseTrackerLink + "xbl/" + player.name;
                                                playerAccount.tracker = `[${baseTrackerLink}xbl/${player.name}](${baseTrackerLink}xbl/${player.name})`;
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
                                    return [
                                        CollectorHelperExitStatus.WAIT,
                                        "I'm sorry, I couldn't understand that, please try again.",
                                    ];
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
                } else {
                    await this.dls.warn(
                        "No uploaded result",
                        "Error reporting an account"
                    );
                    await embedMessage.edit(
                        embed.setDescription(
                            "I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"
                        )
                    );
                    return [CollectorHelperExitStatus.DIE];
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

                if (uploadResult.ballchasing.location) {
                    await embedMessage.edit(
                        embed.setDescription(
                            "Thank you, please wait while I process this replay."
                        )
                    );
                    return [CollectorHelperExitStatus.SUCCESS];
                } else {
                    await embedMessage.edit(
                        embed.setDescription(
                            "I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"
                        )
                    );
                    return [CollectorHelperExitStatus.DIE];
                }

            }



        });
    }

    async confirmAccount(
        command: CommandMessage,
        embed: MessageEmbed,
        embedMessage: Message,
        account: PlayerAccountInput,
        collector: MultiMessageCollectorHelper
    ): Promise<void> {
        await embedMessage.edit(
            embed
                .setDescription(
                    `Adding a new account is permanent, and it cannot be removed. 
Please be sure you are the sole owner of this account before adding it. If you are sure, react with ${Unicode.CHECKMARK_GREEN}, if you want to cancel, react with ${Unicode.REJECT}`
                )
                .addField("Tracker Link", account.tracker)
                .addField("I am sure", Unicode.CHECKMARK_GREEN)
                .addField("I am not sure", Unicode.REJECT)
        );
        const reactionFilterFunction = (reaction: MessageReaction, user: User) =>
            user.id === command.author.id &&
            (reaction.emoji.name === Unicode.CHECKMARK_GREEN ||
                reaction.emoji.name === Unicode.REJECT);
        embedMessage.react(Unicode.CHECKMARK_GREEN).then(() => {
            embedMessage.react(Unicode.REJECT);
        });

        collector
            .add(
                async (
                    reaction: MessageReaction
                ): Promise<CollectorHelperFunctionOutput> => {
                    if (reaction.message.channel.type !== "dm") {
                        await embedMessage.reactions.removeAll();
                    }
                    await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
                    if (reaction.emoji.name === Unicode.CHECKMARK_GREEN) {
                        if (reaction.message.channel.type !== "dm") {
                            await embedMessage.reactions.removeAll();
                        }
                        await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
                        try {
                            await this.playerAccountService.createPlayerAccount(account);
                            await embedMessage.edit(
                                embed
                                    .setDescription(
                                        `Thank you!\nAccount added! You can run ${BotPrefixes.EMILIO}accounts to confirm.`
                                    )
                                    .spliceFields(0, embed.fields.length)
                            );
                            return [CollectorHelperExitStatus.SUCCESS];
                        } catch (e) {
                            await this.dls.reportException(e, "Error while adding account");
                            embed
                                .setDescription(
                                    "I'm sorry, that account appears to be registered to another player."
                                )
                                .spliceFields(0, embed.fields.length);
                            await embedMessage.edit(embed);
                            return [CollectorHelperExitStatus.DIE];
                        }
                    } else {
                        await embedMessage.edit(embed.setDescription("Cancelled"));
                        return [CollectorHelperExitStatus.DIE];
                    }
                },
                {
                    filter: reactionFilterFunction,
                    timeout: 60000,
                    collectorTarget: embedMessage,
                    collectorType: CollectorType.REACTION,
                }
            )
            .start();
    }

    @Command("accounts")
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Get all the accounts you have reported for yourself",
        documentation: {
            verboseDescription: `Get all the accounts (trackers links, https://rocketleague.tracker.network) you have reported for yourself. To report a new account, use ${BotPrefixes.EMILIO}addAccount`,
        },
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("accountLookup", 10)
    )
    @MLECommand()
    async getPlayerAccountHistory(command: CommandMessage): Promise<void> {
        // if (!command.args["mleid"]) {
        //     await command.reply("MLEID is missing, please use format `!accounts [mleid]`");
        //     return;
        // }
        //
        // const mleid = command.args["mleid"];
        // try {
        //     let accounts: PlayerAccount[];
        //     let player: Player;
        //     if (mleid === "me") {
        //         accounts = await this.playerAccountService.getPlayerAccountsByDiscordId(command.author.id);
        //         player = await this.playerService.getPlayerByDiscordId(command.author.id);
        //     } else {
        //         accounts = await this.playerAccountService.getPlayerAccountsByMLEID(mleid);
        //         player = await this.playerService.getPlayerByMLEID(mleid, true);
        //     }
        //     await command.reply(`${player.name}'s accounts: \n${accounts.map(a => `${a.platform} | ${a.tracker.split(" ").join("%20")} | ${a.platformId}`).join("\n")}`);
        // } catch (_e) {
        //     const e: Error = _e;
        //     if (e instanceof NotFoundError) {
        //         await command.reply("Invalid MLEID given, did you type it correctly?");
        //         return;
        //     }
        //     throw e;
        // }
        try {
            const accounts = await this.playerAccountService.getPlayerAccountsByDiscordId(
                command.author.id
            );
            const player = await this.playerService.getPlayerByDiscordId(
                command.author.id
            );
            const response = await this.des.getEmbed({
                title: `${player.name}'s accounts`,
                league: player.league,
                includeThumbnail: false,
                includeLogo: false,
                fields: accounts.map((pa) => ({
                    name: pa.platform,
                    text:
                        pa.tracker?.split(" ")?.join("%20") ||
                        (pa.platformId
                            ? `https://rocketleague.tracker.network/rocket-league/profile/${this.platformService.platformToRtn(
                                pa.platform
                            )}/${pa.platformId}`
                                .split(" ")
                                .join("%20") + " (Auto Generated Link)"
                            : "No Tracker Available."),
                    inline: false,
                })),
            });
            await command.reply(response);
        } catch (_e) {
            const e: Error = _e;
            if (e instanceof NotFoundError) {
                await command.reply(
                    "You have not been located in our Player Database." +
                    " Verify that you have been a Free Agent at one point before trying this command again"
                );
                return;
            }
            throw e;
        }
    }

    @Command("addAccount :link")
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Report a new account to League Operations",
        documentation: {
            verboseDescription:
                "Report a Steam/Xbox/PSN/Epic account to League Operations, using either a tracker link or replay file.",
        },
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("addAccount", 30)
    )
    @MLECommand()
    async addPlayerAccount(command: CommandMessage): Promise<void> {
        let account: PlayerAccountInput;
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN))
            .setTitle("Account Reporting Utility");

        let embedMessage: Message;
        const collector = new MultiMessageCollectorHelper(command);

        if (command.attachments.size) {
            embedMessage = await command.reply(embed);
            account = await this.reportWithReplayAttachment(command, embed, embedMessage, collector);
            await this.confirmAccount(
                command,
                embed,
                embedMessage,
                account,
                collector
            );
            return;
        }

        if (command.args["link"]) {
            embedMessage = await command.reply(embed);
            account = await this.reportWithTrackerArgs(command, embed, embedMessage);
            await this.confirmAccount(
                command,
                embed,
                embedMessage,
                account,
                collector
            );
            return;
        }

        embed
            .setDescription("Are you reporting with a `tracker` or a `replay`? If you are submitting an epic account, you must submit a ranked replay that you played the full duration of.")
            .addField("Tracker", Unicode.NUM_ONE, true)
            .addField("Replay", Unicode.NUM_TWO, true);

        embedMessage = await command.reply(embed);

        await embedMessage.react(Unicode.NUM_ONE);
        await embedMessage.react(Unicode.NUM_TWO);

        await collector
            .add(
                async (
                    reaction: MessageReaction
                ): Promise<CollectorHelperFunctionOutput> => {
                    switch (reaction.emoji.name) {
                        case Unicode.NUM_ONE: {
                            if (reaction.message.channel.type !== "dm") {
                                await embedMessage.reactions.removeAll();
                            }
                            await embedMessage.edit(
                                embed.spliceFields(0, embed.fields.length)
                            );
                            account = await this.reportWithTracker(
                                command,
                                embed,
                                embedMessage
                            );
                            break;
                        }
                        case Unicode.NUM_TWO: {
                            if (reaction.message.channel.type !== "dm") {
                                await embedMessage.reactions.removeAll();
                            }
                            await embedMessage.edit(
                                embed.spliceFields(0, embed.fields.length)
                            );
                            account = await this.reportWithReplay(
                                command,
                                embed,
                                embedMessage
                            );
                            break;
                        }
                        default: {
                            return [CollectorHelperExitStatus.WAIT];
                        }
                    }
                    await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
                    if (reaction.message.channel.type !== "dm") {
                        await embedMessage.reactions.removeAll();
                    }

                    // Confirm Account
                    this.confirmAccount(
                        command,
                        embed,
                        embedMessage,
                        account,
                        collector
                    );

                    return [CollectorHelperExitStatus.SUCCESS];
                },
                {
                    collectorType: CollectorType.REACTION,
                    collectorTarget: embedMessage,
                    filter: (arg0: MessageReaction, user: User) =>
                        user.id === command.author.id,
                }
            )
            .start();

    }
}
