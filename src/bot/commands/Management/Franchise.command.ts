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
import { ITeamService } from "../../../services/Team/TeamService";
import { Team } from "../../../models/Team/Team.type";


export abstract class FranchiseCommand {
    @lazyInject(TYPES.TeamManagementService) teamManagementService: ITeamManagementService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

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
        let team: Team;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(_e){
            const e: Error = _e;
            if (e instanceof NotFoundError) {
                await command.reply("Invalid team name given, did you type it correctly?");
                return;
            }
            throw e;
        }
        let player: Player;
        try {
            player = await this.playerService.getPlayerByMLEID(command.args["mleid"]);
        } catch (_e){
            const e: Error = _e;
            if (e instanceof NotFoundError) {
                await command.reply("Invalid MLEID given, did you type it correctly?");
                return;
            }
            throw e;
        }
        await this.teamManagementService.assignFranchiseManager(team, player);
        command.reply(`${player.name} is now the FM of the ${team.name}!`);


       
    }
}