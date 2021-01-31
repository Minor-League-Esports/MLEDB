import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { ILeagueService } from "../../../services/League/LeagueService";
import { League } from "../../../models/db/Enums/League";
import {Chrono} from "chrono-node";

const toEasternTime = (datetime: Date): string => {
    return datetime.toLocaleString("en-US", {timeZone: "America/New_York"}) + " ET";
};

export abstract class ScheduleMatchCommand {
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @lazyInject(TYPES.FixtureService) FixtureService: IFixtureService;
    @lazyInject(TYPES.LeagueService) LeagueService: ILeagueService;
    @lazyInject(TYPES.Chrono) chrono: Chrono;

    @Command("schedule :league :datetime")
    @Infos({
        authTier:AuthenticationTier.CAPTAIN,
        description:"Schedule a Match",
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.CAPTAIN)
    )
    @MLECommand()
    async help(command: CommandMessage): Promise<void> {
        const channelId = command.channel.id;
        const fixtures = await this.FixtureService.getFixtures({ channelId }, true);
        if (fixtures.length > 1) {
            const fixtureIds = fixtures.map(f => f.id);
            throw new Error(`Multiple fixtures found with matching 'channelId' when scheduling (ids: [${fixtureIds}], channelId: ${channelId})`);
        }
        const fixture = fixtures[0];

        // Parse args manually because DiscordTS doesn't support spaces in arguments (datetime)
        const tokens = command.commandContent.split(" ");
        if (tokens.length === 1) {
            await command.reply("League and date/time are missing, please use format `!schedule [league] [date/time]`");
            return;
        }
        const leagueString = tokens[1];
        if (tokens.length === 2) {
            await command.reply("Date/time is missing, please use format `!schedule [league] [date/time]`");
            return;
        }
        const datetimeString = tokens.slice(2, tokens.length).join(" ");

        const league = this.LeagueService.resolveLeague(leagueString);
        if (league === League.UNKNOWN) {
            await command.reply(`Unknown league ${leagueString}. Please specify a valid league.`);
            return;
        }


        const datetime = this.chrono.parseDate(datetimeString, new Date(), {forwardDate: true});

        command.reply(toEasternTime(datetime));

        console.log("from", fixture.match.from);
        console.log("to", fixture.match.to);

        if (datetime < fixture.match.from) {
            await command.reply(`Scheduled date/time cannot occur before the Match start period (${toEasternTime(fixture.match.from)})`);
            return;
        }
        else if (datetime > fixture.match.to) {
            await command.reply(`Scheduled date/time cannot occur before the Match start period (${toEasternTime(fixture.match.from)})`);
            return;
        }

        command.reply(`Fixture: ${fixture.home.name} v. ${fixture.away.name}.
        League: ${league}
        date/time: ${toEasternTime(datetime)}.`);
    }
}