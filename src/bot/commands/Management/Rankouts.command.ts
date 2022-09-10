import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {IEloDbService} from "../../../services/Elo/EloDbService";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {CollectorHelperExitStatus, MultiMessageCollectorHelper} from "../../helpers/CollectorHelpers";
import {Message, MessageEmbed} from "discord.js";
import {Unicode} from "../../../models/db/Enums/Unicode";
import {ILeagueService} from "../../../services/League/LeagueService";
import {IEloService} from "../../../services/Elo/EloService";
import {League} from "../../../models/db/Enums/League";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IEloWorkerService} from "../../../services/Elo/EloWorkerService";


export abstract class FranchiseCommand {
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.DiscordEmbedService) embedService: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.EloWorkerService) ews: IEloWorkerService;

    @Command("rankdown")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("rankdown", 10)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Accept a rank down if you are eligible",
        documentation: {
            verboseDescription: "If you have received a notification that you are eligible to rank down, use this command to execute the rank down. This rank down will be **immediate**, and you will be unable to play any more MLE matches in the current week",
        }
    })
    async rankdown(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("MLEDB Rankdowns Disabled!")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("Sprocket now handles all rankdowns. Lo.rankdown no longer functions and will shortly be removed.","\u200B");
        await command.reply(embed);
    }

    @Command("rankout :mention :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Rank a player into a specific league",
        documentation: {
            verboseDescription: "Manually rank a player into the specified league. (if Discord ID add id_ before the id!)",
        }
    })
    async rankout(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("MLEDB Rankdowns Disabled!")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("Sprocket now handles all rankouts. Lo.rankout no longer functions and will shortly be removed.","\u200B");
        await command.reply(embed);
    }
}
