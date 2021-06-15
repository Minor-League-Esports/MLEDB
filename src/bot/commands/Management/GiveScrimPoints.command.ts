import { injectable } from "inversify";
import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { TYPES } from "../../../services/types";
import { EligibilityDataInput } from "../../../models/db/EligibilityData/EligibilityData.inputs";
import { IEligibilityDataService } from "../../../services/Eligibility/EligibilityDataService";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";

@injectable()
export abstract class GiveScrimPointsCommand {
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.EligibilityDataService) eds: IEligibilityDataService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    @Command("giveScrimPoints :identification :points")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Manually gives a player scrim points",
        documentation: {
            verboseDescription:
                "Gives a player scrim points by specifying both point value and days ago they should have received the points",
            args: {
                identification: "The player you'd like to give scrim points to by MLE ID or mention",
                points: "The amount of points, negative numbers will take away scrim points.",
            },
        },
    })
    @MLECommand()
    async giveScrimPoints(command: CommandMessage): Promise<void> {
        if (!command.args) {
            await command.reply(
                "You need to add arguments here. Please use format `!giveScrimPoints [identification] [pointValue]`"
            );
            return;
        }
        if (!command.args["identification"]) {
            await command.reply(
                "You need to add a player identification. Please use format `!giveScrimPoints [identification] [pointValue]`"
            );
            return;
        }
        if (!command.args["points"]) {
            await command.reply(
                "You need to specify a number of points. Please use format `!giveScrimPoints [identification] [pointValue]`"
            );
            return;
        }
        try {
            const player = await this.dhs.resolvePlayerId(command.args["identification"].toString());
            const points = Number.parseInt(command.args["points"]);

            const eDInput = new EligibilityDataInput();

            eDInput.player = player.id;
            eDInput.scrimPoints = points;
            eDInput.scrim = -1;

            await this.eds.createEligibilityData(eDInput);

            const embed = await this.des.getGenericEmbed(`${player.name} has been given ${points} scrim points by LO`);
            await command.reply(embed);
        } catch (e) {
            const embed = await this.des.getGenericEmbed(
                "Failure to assign Scrim Points. Please check parameters and use format `!giveScrimPoints [identification] [pointValue]`"
            );
            await command.reply(embed);
            return;
        }
    }
}
