import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ITeamService } from "../../../services/Team/TeamService";
import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { RateLimitGuard } from "../../guards/RateLimitGuard";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { MLECommand } from "../../helpers/MLECommand";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { Team } from "../../../models/db/Team/Team.type";
import { Unicode } from "../../../models/db/Enums/Unicode";
import { Role } from "../../../models/db/Enums/Role";
import { League, LeagueOrdinals } from "../../../models/db/Enums/League";
import { ILeagueService } from "../../../services/League/LeagueService";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { IEligibilityService } from "../../../services/Eligibility/EligibilityService";
import { IFranchiseStaffService } from "../../../services/FranchiseStaff/FranchiseStaffService";
import { ISalaryCapService } from "../../../services/SalaryCap/SalaryCapService";
import { ILogService } from "../../../services/Log/LogService";

export abstract class TeamInfoCommand {
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.EligibilityService) es: IEligibilityService;
    @lazyInject(TYPES.FranchiseStaffService) fss: IFranchiseStaffService;
    @lazyInject(TYPES.SalaryCapService) scs: ISalaryCapService;

    @Command("teaminfo :team_name")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("teaminfo", 10),
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Get roster info about a team",
        documentation: {
            verboseDescription: "Shows all players on a team's roster, including their league and any staff positions they hold",
            args: {
                team_name: "The name of the team that you would like to look up"
            }
        }
    })
    @MLECommand()
    async teamInfo(command: CommandMessage): Promise<void> {
        console.log("Entering teamInfo command");
        if (!command.args["team_name"]) {
            console.log("No team name provided");
            await command.reply(await this.des.getGenericEmbed("Please provide a team name!", ""));
            return;
        }
        let team: Team;
        try {
            const team_name = await this.brandingService.toProperCase(command.args.team_name);
            console.log(`Attempting to fetch team: ${team_name}`);
            team = await this.teamService.getTeamByName(team_name, ["franchiseManager", "generalManager", "prSupport"]);
            console.log(`Fetched team: ${team.name}`);
        } catch (e) {
            console.log("Error fetching team", e);
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const embed = await this.des.getTeamEmbed(team.name);
        embed.setTitle(`${team.name} Eligibility and Roster Information Now On Evidence!`)
            .setDescription(`[Evidence Team Page](https://evidence.mlesports.gg/franchises/${team.name}/)`);

        console.log("Sending reply");
        await command.reply(embed);

    }
    @Command("teamEligibility :league :team_name")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("teamEligibility", 10),
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF),
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Get detailed eligibility information on your roster for a specific league.",
        documentation: {
            verboseDescription: "Displays player slot, salary, scrim points, eligibility lapse date for all players on your team in a given league",
            args: {
                league: "The name of the league that you would like to look up",
                team_name: "The name of the team you would like to look up; if unspecified, will default to your team"
            }
        }
    })
    @MLECommand()
    async teamEligibility(command: CommandMessage): Promise<void> {
        if (!command.args["league"]) {
            await command.reply(await this.des.getGenericEmbed("Please provide a league name!", ""));
            return;
        }
        let league: League;
        try {
            league = await this.leagueService.resolveLeague(command.args.league);
            if (league === League.UNKNOWN) {
                await command.reply(await this.des.getGenericEmbed("This is not a valid league.", ""));
                return;
            }
        } catch (e) {
            await command.reply(await this.des.getGenericEmbed("This is not a valid league.", ""));
            return;
        }
        let team: Team;
        try {
            if (!command.args["team_name"]) {
                team = await this.teamService.getTeamByPlayerDiscordId(command.author.id);
            } else {
                const team_name = await this.brandingService.toProperCase(command.args.team_name);
                team = await this.teamService.getTeamByName(team_name);
            }
        } catch (e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const embed = await this.des.getTeamEmbed(team.name);
        embed.setTitle(`${team.name} Eligibility Information Now On Evidence!`)
            .setDescription(`[Evidence Team Page](https://evidence.mlesports.gg/franchises/${team.name}/)`);

        await command.reply(embed);
    }


}
