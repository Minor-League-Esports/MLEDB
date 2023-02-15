import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MessageAttachment, MessageEmbed } from "discord.js";
import { injectable } from "inversify";
import moment from "moment";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { IEloDbService } from "../../../services/Elo/EloDbService";
import { IEloService } from "../../../services/Elo/EloService";
import { lazyInject } from "../../../services/inversify.config";
import { ISeriesService } from "../../../services/Series/SeriesService";
import { ISeriesReplayService } from "../../../services/SeriesReplay/SeriesReplayService";
import { ITeamService } from "../../../services/Team/TeamService";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MLECommand } from "../../helpers/MLECommand";

@injectable()
export abstract class NcpCommands {
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.TeamService) ts: ITeamService;
    @lazyInject(TYPES.SeriesReplayService) srs: ISeriesReplayService;
    @lazyInject(TYPES.SeriesService) ss: ISeriesService;

    @Command("ncpReplay :replayId :winningTeam")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Mark a given replay as an NCP",
        documentation: {
            verboseDescription: "Mark a given replay as an NCP. Sets the winning team accordingly. Will remove any affect from this replay on player's elos and recursively recalculates the elo of all subsequent replays that had players from this replay or any of their opponents. Can be reversed using `!unNcpReplay`. Check the number of connected replays using `!getConnectedReplays`.",
            args: {
                replayId: "The replay to mark as NCP",
                winningTeam: "The team that \"won\" the NCPed replay"
            }
        }
    })
    @MLECommand()
    /**
     * Mark a given replay as an NCP. This replays Elo nodes will be set to their previous node values, removing the effect that this replay had on any player's elo.
     * Then, a list of affected replays is gathered by tracing connections between the players, replays they have played in, and then replays that those players
     * have played in, etc, etc. All \"connected\" replays have their Elo recalculated chronologically.\nThis action can be reversed by `!unNcpReplay`.
     */
    async ncpReplay(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("unNcpReplay :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Un-mark a given replay as an NCP",
        documentation: {
            verboseDescription: "Un-mark a given replay as an NCP. Resets the winning team according to the score of the replay. Will recursively recalculate the elo of all subsequent replays that had players from this replay or any of their opponents. Check the number of connected replays using `!getConnectedReplays`.",
            args: {
                replayId: "The replay to un-mark as an NCP"
            }
        }
    })
    @MLECommand()
    async unNcpReplay(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("ncpSeries :seriesId :winningTeam :numReplays")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Mark a given series as a Full NCP",
        documentation: {
            verboseDescription: "Mark a given series as a Full NCP. Also marks each replay in this series as an NCP and sets the winning team and elo accordingly. See `!help ncpReplay` for more info.",
            args: {
                seriesId: "The series to mark as a Full NCP.",
                winningTeam: "The team that \"won\" the NCPed series.",
                numReplays: "The intended number of replays in this series. If the series has less than this number of replays (because of unplayed games, or if the entire series wasn't played), then dummy replays will fill the missing spots. This is to make sure that team records/standings are still calculated correctly. The dummy replays do not affect player's stats because they are NCPs."
            }
        }
    })
    @MLECommand()
    /**
     * Mark a given series as a Full NCP. This removes any effect on Elo from this entire series by marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help ncpReplay` for more info.
     */
    async ncpSeries(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("unNcpSeries :seriesId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Un-mark a given series as a Full NCP",
        documentation: {
            verboseDescription: "Un-mark a given series as a Full NCP. Also un-marks each replay in this series as an NCP and resets the winning team and elo accordingly. See `!help unNcpReplay` for more info.",
            args: {
                seriesId: "The series to un-mark as a Full NCP"
            }
        }
    })
    @MLECommand()
    /**
     * Un-mark a given series as a Full NCP. This restores the Elo effects of this series by un-marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help unNcpReplay` for more info.
     */
    async unNcpSeries(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("ncpScrim :seriesId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Mark a given scrim series as a Full NCP",
        documentation: {
            verboseDescription: "Mark a given scrim series as a Full NCP. Also marks each replay in this series as an NCP and sets the winning team and elo accordingly. See `!help ncpReplay` for more info.",
            args: {
                seriesId: "The scrim series to mark as a Full NCP.",
            }
        }
    })
    @MLECommand()
    /**
     * Mark a given scrim series as a Full NCP. This removes any effect on Elo from this entire series by marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help ncpReplay` for more info.
     */
    async ncpScrim(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("unNcpScrim :seriesId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Un-mark a given scrim series as a Full NCP",
        documentation: {
            verboseDescription: "Un-mark a given scrim series as a Full NCP. Also un-marks each replay in this series as an NCP and resets the winning team and elo accordingly. See `!help unNcpReplay' for more info.",
            args: {
                seriesId: "The scrim series to un-mark as a Full NCP"
            }
        }
    })
    @MLECommand()
    /**
     * Un-mark a given scrim series as a Full NCP. This restores the Elo effects of this series by un-marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help unNcpReplay` for more info.
     */
    async unNcpScrim(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("addDummyReplay :seriesId :winningTeam")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Add a single dummy replay (NCP) to a series.",
        documentation: {
            verboseDescription: "Add a single dummy replay (NCP) to a series. Useful when teams don't submit all 5 replays for a series, and you need to add some that contain no stats but still have a winner.",
            args: {
                seriesId: "The series to add a dummy replay to.",
                winningTeam: "The team that should be the winner of the dummy replay",
            }
        }
    })
    async addDummyReplay(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("getConnectedReplays :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Shows a list of replays connected to a given replay by the players that play in them.",
        documentation: {
            verboseDescription: "Given a starting replayId, this command finds all elo nodes connected to said replay, then for the replays associated to those elo nodes, recursively finds more elo nodes and replays until we have visited all elo nodes. A list along the way is creating keeping track of connected replays in chronological order.",
            args: {
                replayId: "The replayId for which to find connected replays."
            }
        }
    })
    @MLECommand()
    async getConnectedReplays(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;

        if (!replayId) {
            await command.reply(`Replay ID is missing. Please use format \`${command.prefix}getConnectedReplays [replayId]\``);
            return;
        }

        const replayIdNum = Number.parseInt(replayId);
        if (!replayIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }

        await command.reply(`Finding replays affected by replay ${replayIdNum}...`);
        const replayIds = await this.eloDbService.getConnectedReplayIds([replayIdNum]);

        const now = moment(Date.now());
        const nowStr = now.format("YYYYMMDD-HH:mm:ss");
        const attachment = new MessageAttachment(Buffer.from(replayIds.join("\n"), "utf-8"), `connectedReplays_${replayId}_${nowStr}.txt`);
        
        if (replayIds.length) await command.reply(`Found ${replayIds.length} replays connected to replay ${replayId}`, attachment);
        else await command.reply(`Found ${replayIds.length} replays connected to replay ${replayId}`);
    }

    @Command("isReplayNcp :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Checks if a given replay is marked as an NCP",
        documentation: {
            verboseDescription: "Checks if a given replay is marked as an NCP, and tells you the winning team",
            args: {
                replayId: "The replay to check"
            }
        }
    })
    @MLECommand()
    async isReplayNcp(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;

        if (!replayId) {
            await command.reply(`Replay ID is missing. Please use format \`${command.prefix}isReplayNcp [replayId]\``);
            return;
        }

        const replayIdNum = Number.parseInt(replayId);
        if (!replayIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }
        
        const replay = await this.srs.getSeriesReplayById(replayId);
        const winningTeamName = typeof replay.winningTeam === "string" ? replay.winningTeam : replay.winningTeam?.name;
        const dummyStr = replay.isDummy ? " is a **dummy replay** and is" : "";

        await command.reply(`Replay \`${replayId}\`${dummyStr} is marked as \`ncp=${replay.ncp}\` with winning team ${winningTeamName}.`);
    }

    @Command("isSeriesNcp :seriesId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Checks if a given series is marked as a Full NCP",
        documentation: {
            verboseDescription: "Checks if a given series is marked as a Full NCP, and tells you the result of the series, including any dummy replays in parentheses.",
            args: {
                seriesId: "The series to check"
            }
        }
    })
    @MLECommand()
    async isSeriesNcp(command: CommandMessage): Promise<void> {
        const {seriesId} = command.args;

        if (!seriesId) {
            await command.reply(`Series ID is missing. Please use format \`${command.prefix}isSeriesNcp [seriesId]\``);
            return;
        }

        const seriesIdNum = Number.parseInt(seriesId);
        if (!seriesIdNum) {
            await command.reply("Series ID must be an integer");
            return;
        }

        const series = await this.ss.getSeriesById(seriesId);
        const scoreStr = await this.ss.getSeriesScoreStr(seriesId);

        await command.reply(`Series \`${seriesId}\` is marked as \`fullNcp=${series.fullNcp}\`${`, ${scoreStr}` ?? ""}.`);

    }
}