import { Command, Guard, Infos, CommandMessage } from "@typeit/discord";
import { Chrono } from "chrono-node";
import { injectable } from "inversify";
import moment from "moment";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerAccountService } from "../../../services/Player/PlayerAccountService";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { IReplayFileService } from "../../../services/ReplayFile/ReplayFileService";
import { IScrimEmbedService } from "../../../services/Scrim/ScrimEmbedService";
import { IScrimInternalService } from "../../../services/Scrim/ScrimInternalService";
import { IScrimBanOpts, IScrimManagerService } from "../../../services/Scrim/ScrimManagerService";
import { IScrimStateService } from "../../../services/Scrim/ScrimStateService";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MLECommand } from "../../helpers/MLECommand";

@injectable()
export abstract class QueueInfoCommand {
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.PlayerAccountService) pas: IPlayerAccountService;
    @lazyInject(TYPES.ReplayFileService) rfs: IReplayFileService;
    @lazyInject(TYPES.Chrono) chrono: Chrono;

    @Command("qinfo :mention")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get information about the queue a player is in.",
        documentation: {
            verboseDescription:
                "Get information about the queue a player is in. If passing a discord Id, please prefix it with any random non-number because numbers are weird.",
        },
    })
    @MLECommand()
    async queueInfo(command: CommandMessage): Promise<void> {
        let scrim;
        const player = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"].slice(1));
        if (!player) {
            scrim = await this.sms.getScrimBySnowflake(command.args["mention"].slice(1));
            if (!scrim) {
                await command.channel.send(
                    await this.des.getGenericEmbed("I couldn't figure out which player or scrim you mentioned.")
                );
                return;
            }
        } else {
            scrim = await this.sms.getScrimBySnowflake(player.discordId);
            if (!scrim) {
                await command.channel.send(await this.des.getGenericEmbed(`${player.name} is not queued.`));
                return;
            }
        }

        await this.dhs.safeDm(command.author, {
            content: `${scrim.logTitle}\n\`\`\`${await this.sis.getLogString(scrim)}\`\`\``,
            embed: await this.des.getEmbed(await this.ses.getOptsLobbyInfo(scrim, scrim.hostDiscordId)),
        });
    }

    @Command("qReset :mention")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Purge a specific scrim, by pinged user.",
    })
    @MLECommand()
    async queueReset(command: CommandMessage): Promise<void> {
        const member = command.mentions.users?.first();
        if (!member) {
            await command.reply("You must ping someone.");
            return;
        }
        const player = await this.ps.getPlayerByDiscordId(member.id, true);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        const scrim = await this.sms.getScrimBySnowflake(player.discordId);
        if (!scrim) {
            await command.reply("Player not queued.");
            return;
        }

        await this.sis.setCancelReason(scrim, "A developer cancelled this scrim.");
        await this.sss.queueJob(scrim, ScrimState.CANCEL);
    }

    @Command("qToggle")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Toggle the ability to create new scrims.",
    })
    @MLECommand()
    async queueToggle(command: CommandMessage): Promise<void> {
        const bool = await this.sms.setScrimToggle();
        if (bool) {
            command.channel.send(await this.des.getGenericEmbed("New scrims may be made now."));
        } else {
            command.channel.send(await this.des.getGenericEmbed("New scrims may no longer be made."));
        }
    }

    @Command("qToggleBestOf")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Toggle the ability to create competitive Best Of scrims.",
    })
    @MLECommand()
    async queueToggleBestOf(command: CommandMessage): Promise<void> {
        const bool = await this.sms.setBestOfToggle();
        if (bool) {
            command.channel.send(await this.des.getGenericEmbed("New competitive Best Of scrims may be made now."));
        } else {
            command.channel.send(
                await this.des.getGenericEmbed("New competitive Best Of scrims may no longer be made.")
            );
        }
    }

    @Command("qBan :mention :length :reason")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Ban a player from scrimming for a specified amount of time, in minutes.",
        args: {
            mention: "A Player Disord ID, MLEID, Name, or ping.",
            length: "The number of minutes to ban the player. [optional]",
            reason: 'The reason for the ban. Defaults to `"Banned from queuing by a developer or League Operations member, no reason provided."`',
        },
    })
    @MLECommand()
    async queueBan(command: CommandMessage): Promise<void> {
        const player = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }

        const isLengthMissing = isNaN(Number(command.args["length"]));
        const tokens = command.commandContent.split(" ");
        // if a length is not provided, we need to pretend it's part of the reason
        let reason = tokens.slice(isLengthMissing ? 2 : 3, tokens.length).join(" ");
        if (!reason.trim().length) {
            reason = "Banned from queuing by a developer or League Operations member, no reason provided.";
        } else {
            reason = reason.trim();
        }

        // determine length
        const length = isLengthMissing
            ? await this.sms.getQueueBanDefaultLength(player.discordId)
            : Number(command.args["length"]) * 60;

        // set the ban
        const banOpts: IScrimBanOpts = {
            length: length,
            reason: reason,
        };
        await this.sms.setQueueBanAndInc(player.discordId, banOpts);

        command.reply(
            `${player.name} has been queue banned for ${Math.round(
                length / 60 / 60
            )} hours, for the following reason:\n\`${banOpts.reason}\``
        );
    }

    @Command("qUnban :mention")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Revoke a player's queue ban.",
    })
    @MLECommand()
    async queueUnban(command: CommandMessage): Promise<void> {
        const player = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }

        if (await this.sms.isQueueBanned(player.discordId)) {
            await this.sms.delQueueBan(player.discordId);
            command.reply(`${player.name} is no longer queue banned.`);
        } else {
            command.reply(`${player.name} is not queue banned.`);
        }
    }

    @Command("setScrimPointsMultiplier :mult :until")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Set a scrim points multipler until the provided date.",
        documentation: {
            args: {
                mult: "Multiplied by the base scrim points of a scrim, prior to repeated player penalties.",
                until: "How long until the multiplier expires. Can be a natural language date.",
            },
        },
    })
    @MLECommand()
    async setScrimPointsMultiplier(command: CommandMessage): Promise<void> {
        const mult = Number(command.args["mult"]);
        if (isNaN(mult)) {
            command.channel.send(await this.des.getGenericEmbed("Could not parse your multiplier into a number."));
            return;
        }

        // Parse datetime manually because DiscordTS doesn't support spaces in arguments
        const tokens = command.commandContent.split(" ");
        const datetimeString = tokens.slice(1, tokens.length).join(" ");
        const datetime = moment(
            this.chrono.parseDate(datetimeString, new Date(), {
                forwardDate: true,
            })
        );
        if (!datetime?.isValid()) {
            command.channel.send(await this.des.getGenericEmbed(`Unable to parse date/time \`${datetimeString}\``));
            return;
        }

        await this.sms.setScrimPointsMultiplier(mult, datetime);
        command.channel.send(
            await this.des.getGenericEmbed(
                `Scrim Points Multiplier now set to ${mult.toFixed(
                    2
                )}\nThis multiplier will reset to 1 at ${datetime.toString()}`
            )
        );
    }

    @Command("clearScrimPointsMultiplier")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Clear the current scrim points multiplier.",
    })
    @MLECommand()
    async clearScrimPointsMultiplier(command: CommandMessage): Promise<void> {
        await this.sms.clearScrimPointsMultiplier();
        const mult = await this.sms.getScrimPointsMultiplier();
        command.channel.send(await this.des.getGenericEmbed(`Scrim Points Multiplier reset to ${mult.toFixed(2)}.`));
    }

    @Command("getScrimPointsMultiplier")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get the current scrim points multiplier.",
    })
    @MLECommand()
    async getScrimPointsMultiplier(command: CommandMessage): Promise<void> {
        const mult = await this.sms.getScrimPointsMultiplier();
        command.channel.send(
            await this.des.getGenericEmbed(`Scrim Points Multiplier is currently ${mult.toFixed(2)}.`)
        );
    }

    @Command("qWipeAllBans")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Remove all scrim bans by clearing redis of all related keys. Does not delete ban counts.",
    })
    @MLECommand()
    async queueWipeAllBans(command: CommandMessage): Promise<void> {
        await this.sms.wipeAllQueueBans();
        command.reply("All queue bans have been reset.");
    }

    @Command("qGetBanCount :mention")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get how many times a player has been banned from queue.",
    })
    @MLECommand()
    async queueGetBanCount(command: CommandMessage): Promise<void> {
        const player = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }

        const count = await this.sms.getQueueBanCount(player.discordId);
        const defaultBanLength = await this.sms.getQueueBanDefaultLength(player.discordId);

        // if the player is currently banned, set response to be a new string + response
        let response = `${player.name} has been banned ${count} times.\nIf banned right now, they would be banned for ${
            defaultBanLength / 60 / 60
        } hours.`;
        if (await this.sms.isQueueBanned(player.discordId)) {
            response =
                `${player.name} is currently banned until ${(
                    await this.sms.getQueueBanExpirationDate(player.discordId)
                )?.toString()}` +
                "\n" +
                response;
        }
        command.reply(response);
    }

    @Command("qSetBanCount :mention :count")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Set how many times a player has been banned from queue.",
    })
    @MLECommand()
    async queueSetBanCount(command: CommandMessage): Promise<void> {
        const player = await this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }

        const count = Number(command.args["count"]);
        if (isNaN(count)) {
            command.reply(`${command.args["count"]} is not a number.`);
        } else {
            await this.sms.setQueueBanCount(player.discordId, count);
            command.reply(`${player.name}'s queue ban count has been set to ${count}`);
        }
    }
}
