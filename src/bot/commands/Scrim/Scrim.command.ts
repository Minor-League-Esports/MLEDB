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
import {Message, MessageEmbed} from "discord.js";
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
import {ILogService} from "../../../services/Log/LogService";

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
    @lazyInject(TYPES.LogService) ls: ILogService;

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
        const embed = new MessageEmbed()
            .setTitle("Discord Scrims Disabled!")
            .setURL("")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("Please visit https://app.sprocket.gg/ to queue a scrim and submit replays!","\u200B");
        await command.reply(embed);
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
        const embed = new MessageEmbed()
            .setTitle("Discord Scrims Disabled!")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("Please visit https://app.sprocket.gg/ to queue a scrim and submit replays!","\u200B");
        await command.reply(embed);
    }
}
