import {injectable} from "inversify";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {TYPES} from "../../../services/types";
import {IEligibilityDataService} from "../../../services/Eligibility/EligibilityDataService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { MessageEmbed } from "discord.js";

@injectable()
export abstract class GiveScrimPointsCommand {
    @lazyInject(TYPES.DiscordHelperService) dhs:IDiscordHelperService;
    @lazyInject(TYPES.EligibilityDataService) eds: IEligibilityDataService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    @Command("giveScrimPoints :identification :points")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Manually gives a player scrim points",
        documentation: {
            verboseDescription: "Gives a player scrim points by specifying both point value and days ago they should have received the points",
            args: {
                identification: "The player you'd like to give scrim points to by MLE ID or mention (add id_ before the discord id!)",
                points: "The amount of points, negative numbers will take away scrim points.",
            }
        }
    })
    @MLECommand()
    async giveScrimPoints(command: CommandMessage): Promise<void>{
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }
}