import {injectable} from "inversify";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {TYPES} from "../../../services/types";
import {EligibilityDataInput} from "../../../models/db/EligibilityData/EligibilityData.inputs";
import {IEligibilityDataService} from "../../../services/Eligibility/EligibilityDataService";

@injectable()
export abstract class GiveScrimPointsCommand {
    @lazyInject(TYPES.DiscordHelperService) dhs:IDiscordHelperService;
    @lazyInject(TYPES.EligibilityDataService) eds: IEligibilityDataService;

    @Command("giveScrimPoints :identification :pointValue")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Manually gives a player scrim points",
        documentation: {
            verboseDescription: "Gives a player scrim points by specifying both point value and days ago they should have received the points",
            args: {
                identification: "The player you'd like to give scrim points to by MLE ID",
                pointValue: "The amount of points",
            }
        }
    })
    @MLECommand()
    async giveScrimPoints(command: CommandMessage): Promise<void>{
        if (!command.args){
            await command.reply("You need to add arguments here.");
            return ;
        }
        const player = await this.dhs.resolvePlayerId(command.args["identification"].toString());
        const points = Number.parseInt(command.args["pointValue"]);

        const eDInput = new EligibilityDataInput();

        eDInput.player = player.id;
        eDInput.scrimPoints = points;
        eDInput.scrim = 77;
        await this.eds.createEligibilityData(eDInput);
    }
}