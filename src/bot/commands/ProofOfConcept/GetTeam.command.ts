import {NotFoundError} from "@mikro-orm/core";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {Team} from "../../../models/db/Team/Team.type";
import {TeamService} from "../../../services/Team/TeamService";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { RateLimitGuard } from "../../guards/RateLimitGuard";

export abstract class GetTeam {
    @lazyInject(TYPES.TeamService) teamService: TeamService;

    @Command("team :mleid")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("team", 10),
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "See what team an MLE player is on",
        documentation: {
            verboseDescription: "See what team an MLE player is on",
            args: {
                mleid: "The MLEID of the player to check"
            }
        }
    })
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