import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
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
import {IScrimCollectorService} from "../../../services/Scrim/ScrimCollectorService";
import {IScrimInternalService} from "../../../services/Scrim/ScrimInternalService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IReplayFileService, ReplayFileUploadDatas} from "../../../services/ReplayFile/ReplayFileService";
import {ScrimType} from "../../../models/db/Enums/ScrimType";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @lazyInject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;

    @Command("q")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("queueScrim", 30)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Open a thread to set up a new scrim and enter the queue."
    })
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }

        const player = await this.playerService.getPlayerByDiscordId(author.id, ["team"]);
        let scrim = await this.scrimManagerService.getScrimBySnowflake(player.discordId);

        // If we find a scrim and it should have timed out, tell the player they'll need to retry this command.
        // If we find a scrim and it has not timed out, tell the player they can't join multiple scrims.
        // If we don't find a scrim, make one.
        if (scrim) {
            if (await this.scrimInternalService.hasTimedOut(scrim)) {
                await author.send(
                    await this.des.getGenericEmbed(
                        "Nobody has submitted replays for your previous scrim.",
                        "It has timed out. Please wait for your Scrim Cancelled DM before attempting to requeue.",
                        scrim.league
                    )
                );
                await this.scrimInternalService.setCancelReason(scrim, "Your scrim has timed out while waiting for replays.");
                await this.scrimStateService.queueJob(scrim, ScrimState.CANCEL);
                return;
            } else {
                await author.send(
                    await this.des.getGenericEmbed(
                        "You may only join one scrim at a time.",
                        undefined,
                        scrim.league
                    )
                );
                return;
            }
        } else {
            scrim = new ScrimInternal(player);
            const settings = await this.scrimManagerService.getScrimSettings(player.discordId);
            if (settings) {
                await this.scrimInternalService.applySettings(scrim, settings);
            }
            await this.scrimStateService.start(scrim);
        }
    }

    @Command("qr")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Open a thread to submit replays for your scrim.",
    })
    @MLECommand()
    async queueReplays(command: CommandMessage): Promise<void> {
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }


        const player = await this.playerService.getPlayerByDiscordId(command.author.id, true);
        const scrim = await this.scrimManagerService.getScrimBySnowflake(player.discordId);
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

        await this.scrimStateService.queueJob(scrim, ScrimState.COLLECT_REPLAYS);

        // if (scrim.scrimType === ScrimType.BEST_OF) {
        //     const embed = await this.des.getGenericEmbed(
        //         "How many replays are you about to submit?",
        //         `Please say any number from ${Math.ceil(scrim.numGames / 2)} to ${scrim.numGames}.`,
        //         scrim.league
        //     );
        //     const numGamesMessage = await author.send(embed);
        //     const collector = new MultiMessageCollectorHelper(numGamesMessage);
        //     collector.add(async (msg: Message) => {
        //         const number = Number(msg.content);
        //         if (msg.deletable) {
        //             msg.delete();
        //         }
        //
        //         if (isNaN(number)) {
        //             await author.send(await this.des.getGenericEmbed("Replay submission cancelled.", "I couldn't figure out what number you said.", scrim.league));
        //         }
        //         else if (number < Math.ceil(scrim.numGames / 2) || number > scrim.numGames) {
        //             await author.send(await this.des.getGenericEmbed("Replay submission cancelled.", `${number} is not from ${Math.ceil(scrim.numGames / 2)} to ${scrim.numGames}.`, scrim.league));
        //         }
        //         else {
        //             await this.scrimInternalService.setExpectedReplayCount(scrim, number);
        //         }
        //
        //         return [CollectorHelperExitStatus.SUCCESS];
        //     }, {
        //         collectorType: CollectorType.MESSAGE,
        //         filter: (m: Message) => m.author.id === player.discordId,
        //         timeout: 90000, // 90 seconds
        //         max: 1
        //     });
        //     collector.finally(async () => {
        //         if (numGamesMessage.deletable) {
        //             await numGamesMessage.delete();
        //         }
        //     });
        //     await collector.start();

        //     if (!scrim.expectedReplayCount) {
        //         await this.scrimStateService.queueJob(scrim, ScrimState.AWAITING_REPLAYS);
        //         return;
        //     }
        // }

        const replayMessage = await author.send(
            await this.des.getGenericEmbed(
                "Please post your replays.",
                "Once you have posted all the replays, I will start reacting one by one as I upload them.\nOnce I have reacted to every replay, please let me know to go on by saying `continue`.",
                scrim.league
            )
        );

        await this.scrimInternalService.setReplayMessage(scrim, replayMessage);
        await this.scrimInternalService.setSubmitter(scrim, player);

        const uploadDataPromises: Promise<ReplayFileUploadDatas>[] = [];
        const expectedScrimNum = await this.scrimInternalService.getNumReplays(scrim);
        await new MultiMessageCollectorHelper(replayMessage).add(async (message: CommandMessage): Promise<CollectorHelperFunctionOutput> => {
            if (message.content === "continue") {
                const number = uploadDataPromises.length;
                await this.scrimInternalService.setExpectedReplayCount(scrim,number);
                switch(scrim.scrimType){
                    case ScrimType.ROUND_ROBIN:
                        if(number !== scrim.numGames){
                            await author.send(await this.des.getGenericEmbed("Replay submission cancelled.", `Your scrim requires ${number} replays.\nPlease run the \`!qr\` command again.`, scrim.league));
                            await this.scrimStateService.queueJob(scrim, ScrimState.RESET_REPLAYS);
                            return [CollectorHelperExitStatus.FAIL];
                        }else{
                            return [CollectorHelperExitStatus.SUCCESS];
                        }
                    case ScrimType.BEST_OF:
                        if (number < Math.ceil(scrim.numGames / 2) || number > scrim.numGames) {
                            await author.send(await this.des.getGenericEmbed("Replay submission cancelled.", `${number} is not from ${Math.ceil(scrim.numGames / 2)} to ${scrim.numGames}.\nPlease run the \`!qr\` command again.`, scrim.league));
                            await this.scrimStateService.queueJob(scrim, ScrimState.RESET_REPLAYS);
                            return [CollectorHelperExitStatus.FAIL];
                        }else{
                            return [CollectorHelperExitStatus.SUCCESS];
                        }
                }
            }
            if (message.attachments.size && uploadDataPromises.length < expectedScrimNum) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const attachment of message.attachments.values()) {
                    const isReplay = attachment.name?.endsWith(".replay");
                    if (!isReplay) {
                        return [CollectorHelperExitStatus.WAIT, "That does not appear to be a valid replay file."];
                    }
                    if (attachment && attachment.name) {
                        uploadDataPromises.push(this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size));
                        await message.react("✅");
                    }

                    return [CollectorHelperExitStatus.WAIT];
                }
            }
            return [CollectorHelperExitStatus.FAIL, "Please attach a file!"];
        }, {
            timeout: 90000,
            filter: (arg0: Message) => {
                return !arg0.author.bot && arg0.author.id === author.id;
            }
        }).finally(async () => {
            await author.send(
                await this.des.getGenericEmbed(
                    "Please wait.",
                    "I am now attempting to send the replays to Ballchasing and generate series data. This may take some time.",
                    scrim.league
                )
            );
            const uploadDatas = await Promise.all(uploadDataPromises);
            await this.scrimInternalService.pushReplayUploadResponses(scrim, uploadDatas.map(ud => ud.ballchasing));
            scrim.replayFilesCollected = uploadDatas.length;
            await this.scrimStateService.queueJob(scrim, ScrimState.PULL_REPLAYS);
        }).onFail(async () => {
            await this.scrimStateService.queueJob(scrim, ScrimState.RESET_REPLAYS);
        }).start();
    }

    @Command("qReset")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Purge a specific scrim, by pinged user.",
    })
    @MLECommand()
    async queueReset(command: CommandMessage): Promise<void> {
        const member = command.mentions.users?.first();
        if (!member) {
            await command.reply("You must ping someone.");
            return;
        }
        const player = await this.playerService.getPlayerByDiscordId(member.id, true);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        const scrim = await this.scrimManagerService.getScrimBySnowflake(player.discordId);
        if (!scrim) {
            await command.reply("Player not queued.");
            return;
        }

        await this.scrimInternalService.setCancelReason(scrim, "A developer cancelled this scrim.");
        await this.scrimStateService.queueJob(scrim, ScrimState.CANCEL);
    }
}