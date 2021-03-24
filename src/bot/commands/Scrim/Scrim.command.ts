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
import {IScrimCollectorService} from "../../../services/Scrim/ScrimCollectorService";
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

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @lazyInject(TYPES.ScrimEmbedService) scrimEmbedService: IScrimEmbedService;
    @lazyInject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;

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
            player = await this.playerService.getPlayerByDiscordId(author.id, ["team"]);
        }
        catch (e) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You are not a Free Agent or player.", "In order to queue, please apply for Free Agency in <#435916842343727106> and wait for your application to be processed."));

            if (this.discordClient.user) {
                await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
            }
            return;
        }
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

                if (this.discordClient.user) {
                    await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
                }
                return;
            } else {
                await author.send(await this.des.getEmbed({
                    title: "You may only join one scrim at a time.",
                    desc: "Here are your current scrim's settings.",
                    league: scrim.league,
                    fields: [await this.scrimEmbedService.getFieldCurrentOptions(scrim)]
                }));

                if (this.discordClient.user) {
                    await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
                }
                return;
            }
        } else {
            // Check if no accounts
            const accounts = await this.playerAccountService.getPlayerAccountsByMLEID(player.mleid);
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
            if (!(await this.scrimManagerService.getScrimToggle())) {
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
            if (await this.scrimManagerService.isScrimBanned(player.discordId)) {
                const length = await this.scrimManagerService.getScrimBan(player.discordId) - new Date().getTime();
                const [hours, minutes] = [
                    length / 1000 / 60 / 60,
                    length / 1000 / 60
                ];
                const [roundHours, roundMinutes] = [
                    Math.floor(hours),
                    Math.floor(minutes) - Math.floor(hours) * 60
                ];
                const timeString = `${roundHours > 0 ? `${roundHours} hours, ` : ""}${roundMinutes > 0 ? `${roundMinutes} minutes` : "1 minute"}`;
                await this.dhs.safeDm(command.author,
                    await this.des.getGenericEmbed(
                        "You are currently banned from joining queues.",
                        `Your ban will last another ${timeString}.`,
                        player.league
                    ));

                if (this.discordClient.user) {
                    await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
                }
                return;
            }

            // Make a new scrim
            scrim = new ScrimInternal(player);
            scrim.id = await this.scrimManagerService.getScrimCount();
            const settings = await this.scrimManagerService.getScrimSettings(player.discordId);
            if (settings) {
                await this.scrimInternalService.applySettings(scrim, settings);
            }
            await this.scrimStateService.start(scrim);

            if (this.discordClient.user) {
                await command.reactions.cache.get(Emojis.LOADING)?.users.remove(this.discordClient.user.id);
            }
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
                            scrim.resetReplaysReason = `Your scrim requires ${number} replays.\nPlease run the \`!qr\` command again.`;
                            return [CollectorHelperExitStatus.DIE];
                        }else{
                            return [CollectorHelperExitStatus.SUCCESS];
                        }
                    case ScrimType.BEST_OF:
                        if (number < Math.ceil(scrim.numGames / 2) || number > scrim.numGames) {
                            scrim.resetReplaysReason = `${number} is not from ${Math.ceil(scrim.numGames / 2)} to ${scrim.numGames}.\nPlease run the \`!qr\` command again.`;
                            return [CollectorHelperExitStatus.DIE];
                        }else{
                            return [CollectorHelperExitStatus.SUCCESS];
                        }
                }
            }
            if (uploadDataPromises.length === scrim.numGames){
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
                        uploadDataPromises.push(this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size));
                        await message.react("✅");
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

    @Command("qReset :mention")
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

    @Command("qToggle")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Toggle the ability to create new scrims.",
    })
    @MLECommand()
    async queueToggle(command: CommandMessage): Promise<void> {
        const bool = await this.scrimManagerService.setScrimToggle();
        if (bool) {
            command.channel.send(await this.des.getGenericEmbed("New scrims may be made now."));
        }
        else {
            command.channel.send(await this.des.getGenericEmbed("New scrims may no longer be made."));
        }
    }

    @Command("qBan :mention :length")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Ban a player from scrimming for a specified amount of time, in minutes.",
    })
    @MLECommand()
    async queueBan(command: CommandMessage): Promise<void> {
        const player = await this.playerService.resolvePlayer(command.mentions.users.first() ?? command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }

        let length: number = 1000 * 60 * 60 * 24;
        if (!isNaN(Number(command.args["length"]))) {
            length = Number(command.args["length"]) * 1000 * 60;
        }

        await this.scrimManagerService.setScrimBan(player.discordId, length);
        command.reply(`${player.name} has been queue banned for ${Math.round(length / 1000 / 60)} minutes.`);
    }

    @Command("qUnban :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Revoke a player's queue ban.",
    })
    @MLECommand()
    async queueUnban(command: CommandMessage): Promise<void> {
        const player = await this.playerService.resolvePlayer(command.mentions.users.first() ?? command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        
        if (await this.scrimManagerService.isScrimBanned(player.discordId)) {
            await this.scrimManagerService.delScrimBan(player.discordId);
            command.reply(`${player.name} is no longer queue banned.`);
        }
        else {
            command.reply(`${player.name} is not queue banned.`);
        }
    }
}