import {Command, CommandMessage} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {ILeagueService} from "../../../services/League/LeagueService";
import {TYPES} from "../../../services/types";


export abstract class LeagueCommand {
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;

    @Command("league :league")
    @MLECommand()
    async resolveLeague(command: CommandMessage) {
        if (!command.args["league"]) {
            await command.reply("Missing the league dumbass");
            return;
        } else {
            await command.reply(this.leagueService.resolveLeague(command.args["LEAGUE"]));
        }
    }
}