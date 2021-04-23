import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MessageAttachment } from "discord.js";
import { injectable } from "inversify";
import moment from "moment";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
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

    @Command("ncpReplay :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: "",
            args: {

            }
        }
    })
    @MLECommand()
    async ncpReplay(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;
        await this.eloService.markReplayNcp(replayId, true);
    }

    @Command("unNcpReplay :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: "",
            args: {

            }
        }
    })
    @MLECommand()
    async unNcpReplay(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;
        await this.eloService.markReplayNcp(replayId, false);
    }

    @Command("ncpSeries :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: "",
            args: {

            }
        }
    })
    @MLECommand()
    async ncpSeries(command: CommandMessage): Promise<void> {
        // Set series ncp = true
        // Mark each replay as ncp
    }

    @Command("getAffectedReplays :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: "",
            args: {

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