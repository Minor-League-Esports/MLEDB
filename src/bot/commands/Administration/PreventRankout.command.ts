import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IEloWorkerService} from "../../../services/Elo/EloWorkerService";
import {ILogService} from "../../../services/Log/LogService";
import { MessageEmbed } from "discord.js";

export abstract class PreventRankoutCommand {
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.EloWorkerService) eloWorkerService: IEloWorkerService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    @Command("preventRankout :id")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Prevent a player from automatically having their league changed on monday.",
        documentation: {
            verboseDescription: "Prevent a player from automatically having their league changed on monday. *This will only be in effect for a single week, and the player will be handled normally after this coming monday.*",
            args: {
                id: "The player to prevent a rankout for, this can be an MLEID, or a Discord Mention (<@ their discord id >)",
            }
        }
    })
    @MLECommand()
    async preventRankout(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }
}