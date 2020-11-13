import { NotFoundError } from "@mikro-orm/core";
import {Command, CommandMessage} from "@typeit/discord";
import { Team } from "../../../models/Team/Team.type";
import { ITeamService } from "../../../services/Team/TeamService";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";

export abstract class TeamAvgSalCommand {
    @lazyInject(TYPES.TeamService) teamService: ITeamService;

    @Command("TeamAvgSalary :team :league") // TeamAvgSalary is what will be called in discord, team is just a descriptor of a parameter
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

            await command.reply(`The ${team.name} have an average salary of ${salary}`)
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