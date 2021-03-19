import {NotFoundError} from "@mikro-orm/core";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {Team} from "../../../models/db/Team/Team.type";
import {ITeamService} from "../../../services/Team/TeamService";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { RateLimitGuard } from "../../guards/RateLimitGuard";

export abstract class TeamAvgSalCommand {
    @lazyInject(TYPES.TeamService) teamService: ITeamService;

    @Command("teamAvgSalary :team :league")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("teamAvgSalary", 10),
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Get the average salary for a team",
        documentation: {
            verboseDescription: "Get the average of the salary of all players on a team",
            args: {
                team: "The team to get the average salary for",
                league: "The league within that team to get the average salary for (optional)"
            }
        }
    })
    @MLECommand()
    async TeamAvgSalary(command: CommandMessage): Promise<void> {
        if (!command.args["team"]) {
            await command.reply("team is missing , please use format `!TeamAvgSalary [team]`");
            return;
        }
        const teamName = command.args["team"]; // sets a variable to the "arguments" coming after TeamAvgSalary it is just a string

        try {
            const team: Team = await this.teamService.getTeamByName(teamName);
            const salary = await this.teamService.getAverageSalaryForTeam(team);

            await command.reply(`The ${team.name} have an average salary of ${salary}`);
        } catch (_e) {
            const e: Error = _e;
            if (e instanceof NotFoundError) {
                await command.reply("Invalid team given, did you type it correctly?");
                return;
            }
            throw e;
        }
    }
}