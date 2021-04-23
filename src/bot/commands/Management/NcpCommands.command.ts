import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MessageAttachment } from "discord.js";
import { injectable } from "inversify";
import moment from "moment";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { IEloDbService } from "../../../services/Elo/EloDbService";
import { IEloService } from "../../../services/Elo/EloService";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MLECommand } from "../../helpers/MLECommand";

@injectable()
export abstract class NcpCommands {
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;

    @Command("ncpReplay :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Mark a given replay as NCP",
        documentation: {
            verboseDescription: "Mark a given replay as NCP. This replays Elo nodes will be set to their previous node values, removing the effect that this replay had on any player's elo. Then, a list of affected replays is gathered by tracing connections between the players, replays they have played in, and then replays that those players have played in, etc, etc. All \"connected\" replays have their Elo recalculated chronologically.\nThis action can be reversed by \`!unNcpReplay\`.",
            args: {
                replayId: "The replay to mark as NCP."
            }
        }
    })
    @MLECommand()
    async ncpReplay(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;
        if (!replayId) {
            await command.reply(`Missing \`replayId\`. Please use format \`!ncpReplay [replayId]\`.`);
            return;
        }

        const replayIds = await this.eloDbService.getConnectedReplayIds(replayId);
        
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to mark \`replayId=${replayId}\` as an NCP, updating its elo and the elo of **${replayIds.length}** connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. Marking \`replayId=${replayId}\` as NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. Marking \`replayId=${replayId}\` as NCP, processing...`);
                    const response = await this.eloService.markReplayNcp(replayId, true);
                    await command.reply(response);            
                }
            },
            onCancel: {
                message: "Cancelled. Please use \`!ncpReplay [replayId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
            onTimeOut: {
                message: "Timed out. Please use \`!ncpReplay [replayId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
        });
    }

    @Command("unNcpReplay :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Un-mark a given replay as NCP",
        documentation: {
            verboseDescription: "Un-mark a given replay as NCP. This replays Elo nodes will be recalculated from their previous nodes, just like if this replay was submitted for the first time. Then, a list of affected replays is gathered by tracing connections between the players, replays they have played in, and then replays that those players have played in, etc, etc. All \"connected\" replays have their Elo recalculated chronologically.",
            args: {
                replayId: "The replay to un-mark as NCP."
            }
        }
    })
    @MLECommand()
    async unNcpReplay(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;
        if (!replayId) {
            await command.reply(`Missing \`replayId\`. Please use format \`!unNcpReplay [replayId]\`.`);
            return;
        }
        
        const replayIds = await this.eloDbService.getConnectedReplayIds(replayId);

        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to *un-mark* \`replayId=${replayId}\` as an NCP, recalculating its elo and the elo of **${replayIds.length}** connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. *Un-marking* \`replayId=${replayId}\` as NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. *Un-marking* \`replayId=${replayId}\` as NCP, processing...`);
                    const response = await this.eloService.markReplayNcp(replayId, false);
                    await command.reply(response);            
                }
            },
            onCancel: {
                message: "Cancelled. Please use \`!ncpReplay [replayId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
            onTimeOut: {
                message: "Timed out. Please use \`!ncpReplay [replayId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
        });
    }

    @Command("ncpSeries :seriesId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Mark a given series as a Full NCP.",
        documentation: {
            verboseDescription: "Mark a given series as a Full NCP. This removes any effect on Elo from this entire series by marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See \`!help ncpReplay\` for more info.",
            args: {
                seriesId: "The series to mark as a Full NCP."
            }
        }
    })
    @MLECommand()
    async ncpSeries(command: CommandMessage): Promise<void> {
        const {seriesId} = command.args;

        if (!seriesId) {
            await command.reply("Series ID is missing. Please use format \`ncpSeries [seriesId]\`.");
            return;
        }

        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to mark \`seriesId=${seriesId}\` as an Full NCP, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. Marking \`seriesId=${seriesId}\` as Full NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. Marking \`seriesId=${seriesId}\` as Full NCP, processing...`);
                    const response = await this.eloService.markSeriesNcp(seriesId, true);
                    await command.reply(response);
                }
            },
            onCancel: {
                message: "Cancelled. Please use \`!ncpSeries [seriesId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
            onTimeOut: {
                message: "Timed out. Please use \`!ncpSeries [seriesId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
        });
    }

    @Command("unNcpSeries :seriesId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Un-mark a given series as a Full NCP.",
        documentation: {
            verboseDescription: "Un-mark a given series as a Full NCP. This restores the Elo effects of this series by un-marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See \`!help unNcpReplay\` for more info.",
            args: {
                seriesId: "The series to un-mark as a Full NCP."
            }
        }
    })
    @MLECommand()
    async unNcpSeries(command: CommandMessage): Promise<void> {
        const {seriesId} = command.args;

        if (!seriesId) {
            await command.reply("Series ID is missing. Please use format \`unNcpSeries [seriesId]\`.");
            return;
        }

        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to *un-mark* \`seriesId=${seriesId}\` as an Full NCP, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. *Un-marking* \`seriesId=${seriesId}\` as Full NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. **Un-marking** \`seriesId=${seriesId}\` as Full NCP, processing...`);
                    const response = await this.eloService.markSeriesNcp(seriesId, false);
                    await command.reply(response);
                }
            },
            onCancel: {
                message: "Cancelled. Please use \`!unNcpSeries [seriesId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
            onTimeOut: {
                message: "Timed out. Please use \`!unNcpSeries [seriesId]\` again.",
                callback: async () => {
                    await command.reply(`Confirmation cancelled or timed out, no action taken.`)
                }
            },
        });
    }

    @Command("getAffectedReplays :replayId")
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
    async getAffectedReplays(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;

        if (!replayId) {
            await command.reply("Replay ID is missing. Please use format \`getAffectedReplays [replayId]\`");
            return;
        }

        await command.reply(`Finding replays affected by replay ${replayId}...`);
        const replayIds = await this.eloDbService.getConnectedReplayIds(replayId);

        const now = moment(Date.now());
        const nowStr = now.format("YYYYMMDD-HH:mm:ss");
        const attachment = new MessageAttachment(Buffer.from(replayIds.join("\n"), 'utf-8'), `affectedReplays_${replayId}_${nowStr}.txt`);
        await command.reply(`Found ${replayIds.length} replays affected by replay ${replayId}`, attachment);
    }
}