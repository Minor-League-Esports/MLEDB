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
import { EmbedFieldData } from "discord.js";
import { Player } from "../../../models/db/Player/Player.type";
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
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Get roster info about a team",
        documentation: {
            verboseDescription:
                "Shows all players on a team's roster, including their league and any staff positions they hold",
            args: {
                team_name: "The name of the team that you would like to look up",
            },
        },
    })
    @MLECommand()
    async teamInfo(command: CommandMessage): Promise<void> {
        if (!command.args["team_name"]) {
            await command.reply(await this.des.getGenericEmbed("Please provide a team name!", ""));
            return;
        }
        let team: Team;
        try {
            const team_name = await this.brandingService.toProperCase(command.args.team_name);
            team = await this.teamService.getTeamByName(team_name, ["franchiseManager", "generalManager", "prSupport"]);
        } catch (e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const roster: Record<League, Array<string>> = (await team.players.init())
            .getItems()
            .sort((a, b) => {
                return Number(a.role.toString() < b.role.toString())
                    ? -1
                    : Number(a.role.toString() === b.role.toString())
                    ? 0
                    : 1;
            })
            .reduce<Record<League, Array<string>>>(
                (r, p) => {
                    if (!r.hasOwnProperty(p.league)) {
                        r[p.league] = [];
                    }
                    if (p.role === Role.NONE) {
                        return r;
                    }

                    let salString = p.salary.toFixed(1).toString();
                    if (salString.length === 3) salString = salString + " ";

                    r[p.league].push(
                        `\`${
                            p.role.toString().startsWith("P") ? p.role.toString().slice(6) + " | " : Unicode.BLANK
                        }${salString} | ${p.name}\``
                    );
                    return r;
                },
                {
                    [League.UNKNOWN]: [],
                    [League.FOUNDATION]: [],
                    [League.ACADEMY]: [],
                    [League.CHAMPION]: [],
                    [League.MASTER]: [],
                    [League.PREMIER]: [],
                }
            );

        const embed = await this.des.getTeamEmbed(team.name, {
            title: `${team.name} Roster`,
        });

        if (team.franchiseManager) {
            embed.addField("Franchise Manager", team.franchiseManager.name, true);
        }

        if (team.generalManager) {
            embed.addField("General Manager", team.generalManager.name);
        }

        const agms = await this.fss.getAssitantGeneralManagers(team);
        if (agms.length) {
            embed.addField(
                "Assistant General Manager",
                agms
                    .map(e => e.name)
                    .sort()
                    .join("\n")
            );
        }

        const captains = await this.fss.getCaptains(team);
        if (captains.length) {
            embed.addField(
                "Captains",
                captains
                    .map(e => e.name)
                    .sort()
                    .join("\n")
            );
        }

        if (team.prSupport) {
            embed.addField("PR Support", team.prSupport.name);
        }

        const leagueToPlayers = (Object.entries(roster) as [League, string[]][]).sort(
            ([league1]: [League, string[]], [league2]: [League, string[]]) =>
                LeagueOrdinals.indexOf(league1) - LeagueOrdinals.indexOf(league2)
        );
        for (const [league, players] of leagueToPlayers) {
            if (players.length) {
                let capHit = 0;
                let cap = 0;
                try {
                    capHit = await this.scs.getCapHit(team, league);
                } catch (e) {
                    await this.ls.reportException(e, "Error while trying to get salary cap hit");
                }
                try {
                    cap = await this.scs.getSalaryCapByLeague(league);
                } catch (e) {
                    await this.ls.reportException(e, "Error while trying to get salary cap");
                }
                const title = `\`[${capHit.toFixed(1)} / ${cap.toFixed(1)}]\` ${league}`;
                embed.addField(title, players.join("\n"));
            }
        }

        await command.reply(embed);
    }
    @Command("teamEligibility :league :team_name")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("teamEligibility", 10),
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Get detailed eligibility information on your roster for a specific league.",
        documentation: {
            verboseDescription:
                "Displays player slot, salary, scrim points, eligibility lapse date for all players on your team in a given league",
            args: {
                league: "The name of the league that you would like to look up",
                team_name: "The name of the team you would like to look up; if unspecified, will default to your team",
            },
        },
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

        let players = await this.playerService.getPlayers({
            team: team,
            league: league,
        });

        if (players.length === 0) {
            await command.reply(await this.des.getGenericEmbed("There are no players rostered to this team", ""));
            return;
        }

        players = players.sort((a, b) =>
            Number(a.role.toString() < b.role.toString()) ? -1 : Number(a.role.toString() === b.role.toString()) ? 0 : 1
        );

        const embed = await this.des.getTeamEmbed(team.name);
        embed
            .setTitle(
                ` ${await this.brandingService.toProperCase(league.toString())} League ${
                    team.name
                } Eligibility Information`
            )
            .setDescription(`Date is in MM/DD/YY Format. Ineligibles are listed as ${Unicode.REJECT}.`);
        const embedDatas = await Promise.all(players.map(async p => await this.getEligibilityInfos(p)));

        embed.addFields(...embedDatas);
        if (players.length % 3 === 1) {
            embed.addField(Unicode.BLANK, Unicode.BLANK, true).addField(Unicode.BLANK, Unicode.BLANK, true);
        }
        if (players.length % 3 === 2) {
            embed.addField(Unicode.BLANK, Unicode.BLANK, true);
        }

        await command.reply(embed);
    }

    private async getEligibilityInfos(player: Player): Promise<EmbedFieldData> {
        const salary = player.salary.toFixed(1);
        const scrimPoints = await this.es.getScrimPoints(player);
        let lapseDate = await this.es.getLapseDate(player);
        lapseDate = lapseDate === "*Currently Ineligible*" ? Unicode.REJECT : lapseDate;

        const slot = player.role.toString().startsWith("P") ? player.role.toString().slice(6) : "Role Not Specified";
        //TODO: Show Slot usages here. Make sure to modify the things below to reflect that.

        const infoAsString = `
\`Slot:   \` ${slot}
\`Salary: \` ${salary}       
\`Points: \` ${scrimPoints}
\`Until:  \` ${lapseDate}
`;
        return { name: player.name, value: infoAsString, inline: true };
    }
}
