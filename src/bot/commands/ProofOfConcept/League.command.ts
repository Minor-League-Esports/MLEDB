import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {ILeagueService} from "../../../services/League/LeagueService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {ISalaryCapService} from "../../../services/SalaryCap/SalaryCapService";


export abstract class LeagueCommand {
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.SalaryCapService) salaryCapService: ISalaryCapService;

    @Command("league :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "No one really knows. Don't worry about it.",
        documentation: {
            verboseDescription: "Soviet sucks"
        }
    })
    @MLECommand()
    async resolveLeague(command: CommandMessage): Promise<void> {
        if (!command.args["league"]) {
            await command.reply("Missing the league dumbass");
            return;
        } else {
            await command.reply(this.leagueService.resolveLeague(command.args["league"]));
        }
    }

    @Command("sc :league :cap")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "No one really knows. Don't worry about it."
    })
    @MLECommand()
    async setSalaryCap(command: CommandMessage): Promise<void> {
        if (!command.args["league"]) {
            await command.reply("Missing the league dumbass");
            return;
        }
        if (!command.args["cap"]) {
            await command.reply("Missing the cap dumbass");
            return;
        }
        if (isNaN(command.args["cap"])) {
            await command.reply("Cap is a number dumbass");
            return;
        }

        await this.salaryCapService.createSalaryCap({
            league: this.leagueService.resolveLeague(command.args["league"]),
            maxSalary: Number(command.args["cap"])
        });
    }
}