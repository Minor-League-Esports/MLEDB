import {Command, Guard, Infos, CommandMessage} from "@typeit/discord";
import {injectable} from "inversify";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimEmbedService} from "../../../services/Scrim/ScrimEmbedService";
import {IScrimInternalService} from "../../../services/Scrim/ScrimInternalService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";

@injectable()
export abstract class QueueInfoCommand {
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;

    @Command("qinfo :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Get information about the queue a player is in.",
        documentation: {
            verboseDescription: "Get information about the queue a player is in. If passing a discord Id, please prefix it with any random non-number because numbers are weird."
        }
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
        }
        else {
            scrim = await this.sms.getScrimBySnowflake(player.discordId);
            if (!scrim) {
                await command.channel.send(
                    await this.des.getGenericEmbed(`${player.name} is not queued.`)
                );
                return;
            }
        }

        await this.dhs.safeDm(
            command.author,
            {
                content: `${scrim.logTitle}\n\`\`\`${await this.sis.getLogString(scrim)}\`\`\``,
                embed: await this.des.getEmbed(await this.ses.getOptsLobbyInfo(scrim, scrim.hostDiscordId))
            }
        );
    }
}
