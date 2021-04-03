import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {TYPES} from "../../../services/types";
import {MLECommand} from "../../helpers/MLECommand";
import {IScrimStateService} from "../../../services/Scrim/ScrimStateService";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper
} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";
import {IScrimInternalService} from "../../../services/Scrim/ScrimInternalService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IReplayFileService, ReplayFileUploadDatas} from "../../../services/ReplayFile/ReplayFileService";
import {ScrimType} from "../../../models/db/Enums/ScrimType";
import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IScrimEmbedService} from "../../../services/Scrim/ScrimEmbedService";
import {Player} from "../../../models/db/Player/Player.type";
import {BotPrefixes} from "../../../models/db/Enums/BotPrefixes";
import {Emojis} from "../../../models/db/Enums/Emojis";
import {Unicode} from "../../../models/db/Enums/Unicode";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.PlayerAccountService) pas: IPlayerAccountService;
    @lazyInject(TYPES.ReplayFileService) rfs: IReplayFileService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;

    @Command("q")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("queueScrim", 30)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Create a new scrim and join it",
        documentation: {
            verboseDescription: "Create a new scrim, configure it to your preference, and open it for others to join. Once enough players have joined, you will be DMed lobby info and teams for your scrim."
        }
    })
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }
        else {
            await command.react(Emojis.LOADING);
        }

        let player: Player;
        try {
            player = await this.ps.getPlayerByDiscordId(author.id, ["team"]);
        }
        catch (e) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You are not a Free Agent or player.", "In order to queue, please apply for Free Agency in <#435916842343727106> and wait for your application to be processed."));

            if (this.discordClient.user) {
                await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
            }
            return;
        }
        let scrim = await this.sms.getScrimBySnowflake(player.discordId);

        // If we find a scrim and it should have timed out, tell the player they'll need to retry this command.
        // If we find a scrim and it has not timed out, tell the player they can't join multiple scrims.
        // If we don't find a scrim, make one.
        if (scrim) {
            if (await this.sis.hasTimedOut(scrim)) {
                await author.send(
                    await this.des.getGenericEmbed(
                        "Nobody has submitted replays for your previous scrim.",
                        "It has timed out. Please wait for your Scrim Cancelled DM before attempting to requeue.",
                        scrim.league
                    )
                );
                await this.sis.setCancelReason(scrim, "Your scrim has timed out while waiting for replays.");
                await this.sss.queueJob(scrim, ScrimState.CANCEL);
                return;
            } else {
                await author.send(await this.des.getEmbed({
                    title: "You may only join one scrim at a time.",
                    desc: "Here are your current scrim's settings.",
                    league: scrim.league,
                    fields: [await this.ses.getFieldCurrentOptions(scrim)]
                }));

                if (this.discordClient.user) {
                    await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
                }
                return;
            }
        } else {
            // Check if no accounts
            const accounts = await this.pas.getPlayerAccountsByMLEID(player.mleid);
            if (!accounts.length) {
                await this.dhs.safeDm(command.author,
                    await this.des.getGenericEmbed(
                        "It appears you have not reported any accounts!",
                        `Rocket League is more fun with accounts. Please report your accounts using \`${BotPrefixes.EMILIO}addaccount\`.`,
                        player.league
                    ));

                if (this.discordClient.user) {
                    await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
                }
                return;
            }

            // Check if scrims are not allowed
            if (!(await this.sms.getScrimToggle())) {
                await this.dhs.safeDm(command.author,
                    await this.des.getGenericEmbed(
                        "New scrims are not currently allowed to be created.",
                        "Scrims have been toggled off by the developers, please try again later.",
                        player.league
                    ));

                if (this.discordClient.user) {
                    await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
                }
                return;
            }

            // Check if player is queue banned
            if (await this.sms.isQueueBanned(player.discordId)) {
                const reason = await this.sms.getQueueBanReason(player.discordId);
                const expirationDate = await this.sms.getQueueBanExpirationDate(player.discordId);
                await this.dhs.safeDm(command.author,
                    await this.des.getGenericEmbed(
                        "You are currently banned from joining queues.",
                        `\`Reason :\` ${reason}\n\`Expires:\` ${expirationDate?.toLocaleString() + " UTC" ?? "*date not found*"}.`,
                        player.league
                    ));

                if (this.discordClient.user) {
                    await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
                }
                return;
            }

            // Make a new scrim
            scrim = new ScrimInternal(player);
            scrim.id = await this.sms.getScrimCount();
            const settings = await this.sms.getScrimSettings(player.discordId);
            if (settings) {
                await this.sis.applySettings(scrim, settings);
            }
            await this.sss.start(scrim);
        }
    }

    @Command("qr")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("qr", 10),
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Submit replays for a completed scrim",
        documentation: {
            verboseDescription: "Submit replays once you have completed a competitive scrim. Statistics will be extracted from the scrim and used to update your MLELO and scrim points, which affects eligibility."
        }
    })
    @MLECommand()
    async queueReplays(command: CommandMessage): Promise<void> {
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }


        const player = await this.ps.getPlayerByDiscordId(command.author.id, true);
        const scrim = await this.sms.getScrimBySnowflake(player.discordId);
        if (!scrim) {
            await author.send("You are not queued.");
            return;
        }

        switch (scrim.state) {
            case ScrimState.AWAITING_REPLAYS:
                break;

            case ScrimState.CHECK_REPLAYS:
            case ScrimState.COLLECT_REPLAYS:
            case ScrimState.CONFIRM_REPLAYS:
                await author.send(
                    await this.des.getGenericEmbed(
                        "Somebody is already submitting replays for this your scrim.",
                        undefined,
                        scrim.league
                    )
                );
                return;

            case ScrimState.PULL_REPLAYS:
                await author.send(
                    await this.des.getGenericEmbed(
                        "Replays for your scrim are currently being processed.",
                        undefined,
                        scrim.league
                    )
                );
                return;

            default:
                await author.send(
                    await this.des.getGenericEmbed(
                        "Your scrim is not ready for replays yet.",
                        undefined,
                        scrim.league
                    )
                );
                return;
        }

        await this.sss.queueJob(scrim, ScrimState.COLLECT_REPLAYS);

        const replayMessage = await author.send(
            await this.des.getGenericEmbed(
                "Please post your replays.",
                "Once you have posted all the replays, I will start reacting one by one as I upload them.\nOnce I have reacted to every replay, please let me know to go on by saying `continue`.",
                scrim.league
            )
        );

        await this.sis.setReplayMessage(scrim, replayMessage);
        await this.sis.setSubmitter(scrim, player);

        const uploadDataPromises: Promise<ReplayFileUploadDatas>[] = [];
        const expectedScrimNum = await this.sis.getNumReplays(scrim);
        await new MultiMessageCollectorHelper(replayMessage)
            .add(async (message: CommandMessage): Promise<CollectorHelperFunctionOutput> => {
                if (message.content === "cancel") {
                    return [CollectorHelperExitStatus.DIE];
                }
                if (message.content === "continue") {
                    // set the number of games, and verify it based on ScrimType
                    const count = uploadDataPromises.length;
                    await this.sis.setExpectedReplayCount(scrim, count);
                    switch (scrim.scrimType) {
                        case ScrimType.ROUND_ROBIN:
                            if (count !== scrim.numGames) {
                                scrim.resetReplaysReason = `Your scrim requires ${count} replays.\nPlease run the \`!qr\` command again.`;
                                return [CollectorHelperExitStatus.DIE];
                            }
                            break;
                        case ScrimType.BEST_OF:
                            if (count < Math.ceil(scrim.numGames / 2) || count > scrim.numGames) {
                                scrim.resetReplaysReason = `${count} is not from ${Math.ceil(scrim.numGames / 2)} to ${scrim.numGames}.\nPlease run the \`!qr\` command again.`;
                                return [CollectorHelperExitStatus.DIE];
                            }
                            break;
                    }

                    await author.send(
                        await this.des.getGenericEmbed(
                            "Please wait.",
                            "I am now attempting to send the replays to Ballchasing and generate series data. This may take some time.\n\n**Fun Fact:** This step is much faster if you use Bakkesmod with Ballchasing auto-upload! You can even set your uploads to private by default, and it won't bother me at all.\n[See here for more details.](https://ballchasing.com/doc/faq#upload)",
                            scrim.league
                        )
                    );

                    const uploadDatas = await Promise.all(uploadDataPromises)
                        // catch this promise because if this specific thing goes wrong,
                        // I want some specific logging to happen
                        .catch(async (e) => {
                            if (!e) {
                                e = new Error("Error while attemtping to download replays from Discord");
                            }
                            await this.dls.reportException(e, "Error while attemtping to download replays from Discord");
                            await this.sis.setResetReplaysReason(scrim, "An error occurred while attempting to download your replays.");
                        });

                    // If something went wrong with the promises, kill the collection
                    if (!uploadDatas) {
                        return [CollectorHelperExitStatus.DIE];
                    }
                    else {
                        await this.sis.pushReplayUploadResponses(scrim, uploadDatas.map(ud => ud.ballchasing));
                        scrim.replayFilesCollected = uploadDatas.length;
                        return [CollectorHelperExitStatus.SUCCESS];
                    }
                }
                if (uploadDataPromises.length === scrim.numGames) {
                    return [CollectorHelperExitStatus.WAIT, "You have reached the maximum amount of replays allotted for this submission. Please say `continue`"];
                }
                if (message.attachments.size && uploadDataPromises.length < expectedScrimNum) {
                    const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                    for (const attachment of message.attachments.values()) {
                        const isReplay = attachment.name?.endsWith(".replay");
                        if (!isReplay) {
                            return [CollectorHelperExitStatus.WAIT, "That does not appear to be a valid replay file."];
                        }
                        if (attachment && attachment.name) {
                            uploadDataPromises.push(this.rfs.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size));
                            await message.react(Unicode.CHECKMARK_GREEN);
                        }

                        return [CollectorHelperExitStatus.WAIT];
                    }
                }
                return [CollectorHelperExitStatus.FAIL, "Please attach a valid replay file."];
            }, {
                timeout: 90000,
                filter: (arg0: Message) => {
                    return !arg0.author.bot && arg0.author.id === author.id;
                }
            })
            .finally(async () => {
                await this.sss.queueJob(scrim, ScrimState.PULL_REPLAYS);
            })
            .onFail(async () => {
                await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            })
            .start();
    }
}