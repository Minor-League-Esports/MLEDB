import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {NotFoundError} from "@mikro-orm/core";
import {PlayerAccount} from "../../../models/PlayerAccount/PlayerAccount.type";
import {Player} from "../../../models/Player/Player.type";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Message} from "discord.js";
import * as superagent from "superagent";
import {MessageCollectorHelper} from "../../helpers/CollectorHelpers";
import {PlayerAccountInput} from "../../../models/PlayerAccount/PlayerAccount.inputs";
import {Platform} from "../../../models/Enums/Platform";
import {AuthenticationGuard} from "../../helpers/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/Enums/AuthenticationTier";
import { ITeamManagementService } from "../../../services/Team/TeamManagementService";


export abstract class FranchiseCommand {
    @lazyInject(TYPES.TeamManagementService) teamManagementService: ITeamManagementService;

    @Command("assignFM :teamName :mleid")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @MLECommand()
    async assignFM(command: CommandMessage) {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!assignFM [teamName] [mleid]`");
            return;
        }
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!assignFM [teamName] [mleid]`");
            return;
        }

    }
}