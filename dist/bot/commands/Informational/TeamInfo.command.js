"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeamInfoCommand = void 0;
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const discord_1 = require("@typeit/discord");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const MLECommand_1 = require("../../helpers/MLECommand");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
const Role_1 = require("../../../models/db/Enums/Role");
const League_1 = require("../../../models/db/Enums/League");
class TeamInfoCommand {
    async teamInfo(command) {
        if (!command.args["team_name"]) {
            await command.reply(await this.des.getGenericEmbed("Please provide a team name!", ""));
            return;
        }
        let team;
        try {
            const team_name = await this.brandingService.toProperCase(command.args.team_name);
            team = await this.teamService.getTeamByName(team_name, ["franchiseManager", "generalManager", "prSupport"]);
        }
        catch (e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }
        const roster = (await team.players.init()).getItems().sort((a, b) => {
            return Number(a.role.toString() < b.role.toString()) ? -1 : Number(a.role.toString() === b.role.toString()) ? 0 : 1;
        }).reduce((r, p) => {
            if (!r.hasOwnProperty(p.league)) {
                r[p.league] = [];
            }
            if (p.role === Role_1.Role.NONE) {
                return r;
            }
            let salString = p.salary.toFixed(1).toString();
            if (salString.length === 3)
                salString = salString + " ";
            r[p.league].push(`\`${p.role.toString().startsWith("P") ? p.role.toString().slice(6) + " | " : Unicode_1.Unicode.BLANK}${salString} | ${p.name}\``);
            return r;
        }, { [League_1.League.UNKNOWN]: [], [League_1.League.FOUNDATION]: [], [League_1.League.ACADEMY]: [], [League_1.League.CHAMPION]: [], [League_1.League.MASTER]: [], [League_1.League.PREMIER]: [] });
        const embed = await this.des.getTeamEmbed(team.name, { title: `${team.name} Roster` });
        if (team.franchiseManager) {
            embed.addField("Franchise Manager", team.franchiseManager.name, true);
        }
        if (team.generalManager) {
            embed.addField("General Manager", team.generalManager.name);
        }
        const agms = await this.fss.getAssitantGeneralManagers(team);
        if (agms.length) {
            embed.addField("Assistant General Manager", agms.map(e => e.name).sort().join("\n"));
        }
        const captains = await this.fss.getCaptains(team);
        if (captains.length) {
            embed.addField("Captains", captains.map(e => e.name).sort().join("\n"));
        }
        if (team.prSupport) {
            embed.addField("PR Support", team.prSupport.name);
        }
        const leagueToPlayers = Object.entries(roster).sort(([league1], [league2]) => League_1.LeagueOrdinals.indexOf(league1) - League_1.LeagueOrdinals.indexOf(league2));
        for (const [league, players] of leagueToPlayers) {
            if (players.length) {
                let capHit = 0;
                let cap = 0;
                try {
                    capHit = await this.scs.getCapHit(team, league);
                }
                catch (e) {
                    if (!(e instanceof Error))
                        throw e;
                    await this.ls.reportException(e, "Error while trying to get salary cap hit");
                }
                try {
                    cap = await this.scs.getSalaryCapByLeague(league);
                }
                catch (e) {
                    if (!(e instanceof Error))
                        throw e;
                    await this.ls.reportException(e, "Error while trying to get salary cap");
                }
                const title = `\`[${capHit.toFixed(1)} / ${cap.toFixed(1)}]\` ${league}`;
                embed.addField(title, players.join("\n"));
            }
        }
        await command.reply(embed);
    }
    async teamEligibility(command) {
        if (!command.args["league"]) {
            await command.reply(await this.des.getGenericEmbed("Please provide a league name!", ""));
            return;
        }
        let league;
        try {
            league = await this.leagueService.resolveLeague(command.args.league);
            if (league === League_1.League.UNKNOWN) {
                await command.reply(await this.des.getGenericEmbed("This is not a valid league.", ""));
                return;
            }
        }
        catch (e) {
            await command.reply(await this.des.getGenericEmbed("This is not a valid league.", ""));
            return;
        }
        let team;
        try {
            if (!command.args["team_name"]) {
                team = await this.teamService.getTeamByPlayerDiscordId(command.author.id);
            }
            else {
                const team_name = await this.brandingService.toProperCase(command.args.team_name);
                team = await this.teamService.getTeamByName(team_name);
            }
        }
        catch (e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }
        let players = await this.playerService.getPlayers({ team: team, league: league });
        if (players.length === 0) {
            await command.reply(await this.des.getGenericEmbed("There are no players rostered to this team", ""));
            return;
        }
        players = players.sort((a, b) => Number(a.role.toString() < b.role.toString()) ? -1 : Number(a.role.toString() === b.role.toString()) ? 0 : 1);
        const embed = await this.des.getTeamEmbed(team.name);
        embed.setTitle(` ${await this.brandingService.toProperCase(league.toString())} League ${team.name} Eligibility Information`)
            .setDescription(`Date is in MM/DD/YY Format. Ineligibles are listed as ${Unicode_1.Unicode.REJECT}.`);
        const embedDatas = await Promise.all(players.map(async (p) => await this.getEligibilityInfos(p)));
        embed.addFields(...embedDatas);
        if (players.length % 3 === 1) {
            embed.addField(Unicode_1.Unicode.BLANK, Unicode_1.Unicode.BLANK, true).addField(Unicode_1.Unicode.BLANK, Unicode_1.Unicode.BLANK, true);
        }
        if (players.length % 3 === 2) {
            embed.addField(Unicode_1.Unicode.BLANK, Unicode_1.Unicode.BLANK, true);
        }
        await command.reply(embed);
    }
    async getEligibilityInfos(player) {
        const salary = player.salary.toFixed(1);
        const scrimPoints = await this.es.getScrimPoints(player);
        let lapseDate = await this.es.getLapseDate(player);
        lapseDate = lapseDate === "*Currently Ineligible*" ? Unicode_1.Unicode.REJECT : lapseDate;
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
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "teamService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LeagueService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "leagueService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "es", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FranchiseStaffService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "fss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SalaryCapService),
    __metadata("design:type", Object)
], TeamInfoCommand.prototype, "scs", void 0);
__decorate([
    (0, discord_1.Command)("teaminfo :team_name"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("teaminfo", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "Get roster info about a team",
        documentation: {
            verboseDescription: "Shows all players on a team's roster, including their league and any staff positions they hold",
            args: {
                team_name: "The name of the team that you would like to look up"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TeamInfoCommand.prototype, "teamInfo", null);
__decorate([
    (0, discord_1.Command)("teamEligibility :league :team_name"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("teamEligibility", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Get detailed eligibility information on your roster for a specific league.",
        documentation: {
            verboseDescription: "Displays player slot, salary, scrim points, eligibility lapse date for all players on your team in a given league",
            args: {
                league: "The name of the league that you would like to look up",
                team_name: "The name of the team you would like to look up; if unspecified, will default to your team"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TeamInfoCommand.prototype, "teamEligibility", null);
exports.TeamInfoCommand = TeamInfoCommand;
