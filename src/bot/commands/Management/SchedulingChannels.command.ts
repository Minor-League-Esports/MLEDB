import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {IFixtureService} from "../../../services/Fixture/FixtureService";
import {lazyInject} from "../../../services/inversify.config";
import {IMatchService} from "../../../services/Match/MatchService";
import {ITeamService} from "../../../services/Team/TeamService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class SchedulingCommand { 
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.MatchService) matchService: IMatchService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    @Command("generate :season")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Generate scheduling channels for the LO server."
    })
    @MLECommand()
    async generate(command: CommandMessage) { 
        if (!command.args["season"] ||
            isNaN(Number(command.args["season"]))) { 
            await command.reply("You must provide a season number.");
            return;
        }

        const seasonNumber = Number(command.args["season"]);
        seasonNumber ? console.log() : console.log();

        // TODO: how does am query
        const allMatches = await this.matchService.getAllMatches(true);
        const allFixtures = await this.fixtureService.getAllFixtures(true);

        console.log(JSON.stringify(allMatches, null, 2));
        console.log("\n\nlol text\n\n");
        console.log(JSON.stringify(allFixtures, null, 2));
    }
}