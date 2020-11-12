import { NotFoundError } from "@mikro-orm/core";
import {Command, CommandMessage} from "@typeit/discord";
import { Team } from "../../../models/Team/Team.type";
import { TeamService } from "../../../services/Team/TeamService";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";

export abstract class GetTeam {
    @lazyInject(TYPES.TeamService) teamService: TeamService;

    @Command("team :mleid")
    @MLECommand()
    async getTeam(command: CommandMessage): Promise<void> {
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing , please use format `!team [mleid]`");
            return;
        }
        const mleid = command.args["mleid"];

        try {
            let team: Team;
            if (mleid === "me") {
                team = await this.teamService.getTeamByDiscordId(command.author.id);
            } else {
                team = await this.teamService.getTeamByMLEID(mleid);
            }

            await command.reply(`You are on the ${team.name} (and they are bad).`);
        } catch (_e) {
            const e: Error = _e;
            if (e instanceof NotFoundError) {
                await command.reply("Invalid MLEID given, did you type it correctly?");
                return;
            }
            throw e;
        }
    }
}