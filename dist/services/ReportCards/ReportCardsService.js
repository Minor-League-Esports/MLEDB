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
exports.ReportCardsService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const ScrimType_1 = require("../../models/db/Enums/ScrimType");
const Color_1 = require("../../models/db/Enums/Color");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const Mode_1 = require("../../models/db/Enums/Mode");
let ReportCardsService = class ReportCardsService {
    getScrimGameResults(replays) {
        const teamsByGame = replays.reduce((message, replay) => {
            var _a, _b;
            const playersByTeam = this.getPlayersByTeamFromReplay(replay);
            message += `\`${playersByTeam[Color_1.Color.BLUE].map(p => p.name).sort().join(" / ")}`;
            message += `  ${(_a = replay.teamStats.getItems().find(t => t.color === Color_1.Color.BLUE)) === null || _a === void 0 ? void 0 : _a.goals}-`;
            message += `${(_b = replay.teamStats.getItems().find(t => t.color === Color_1.Color.ORANGE)) === null || _b === void 0 ? void 0 : _b.goals}  `;
            message += `${playersByTeam[Color_1.Color.ORANGE].map(p => p.name).sort().join(" / ")}\``;
            return message + "\n";
        }, "");
        return { name: "Series Results", value: teamsByGame };
    }
    getLeagueGameResults(replays) {
        const gameByGame = replays.reduce((message, replays) => {
            var _a, _b;
            const teamStat = replays.teamStats.getItems().sort((a, b) => {
                var _a, _b;
                if (!a.team || !b.team) {
                    throw new Error("There are no real teams on the series.");
                }
                return ((_a = a.team) === null || _a === void 0 ? void 0 : _a.name) < ((_b = b.team) === null || _b === void 0 ? void 0 : _b.name) ? -1 : 1;
            });
            message += "`" + ((_a = teamStat[0].team) === null || _a === void 0 ? void 0 : _a.name) + " ";
            message += teamStat[0].goals + "-";
            message += teamStat[1].goals + " ";
            message += ((_b = teamStat[1].team) === null || _b === void 0 ? void 0 : _b.name) + " @ ";
            const dt = replays.played.toLocaleString("en-US", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
            message += dt;
            message += "`";
            return message + "\n";
        }, "");
        return { name: "**Series Results**", value: gameByGame };
    }
    getPlayersByTeamFromReplay(replay) {
        return replay.playerCoreStats.getItems().reduce((playersByTeam, psc) => {
            playersByTeam[psc.color].push(psc.player);
            return playersByTeam;
        }, { [Color_1.Color.BLUE]: [], [Color_1.Color.ORANGE]: [] });
    }
    getPlayerStats(playerName, playerId, replays) {
        let salary;
        const playerStats = replays.reduce((statsObject, replay) => {
            const pcs = replay.playerCoreStats.getItems().find(pcs => pcs.player.id === playerId);
            salary = pcs === null || pcs === void 0 ? void 0 : pcs.player.salary;
            statsObject.goals += pcs === null || pcs === void 0 ? void 0 : pcs.goals;
            statsObject.assists += pcs === null || pcs === void 0 ? void 0 : pcs.assists;
            statsObject.saves += pcs === null || pcs === void 0 ? void 0 : pcs.saves;
            statsObject.shots += pcs === null || pcs === void 0 ? void 0 : pcs.shots;
            statsObject.mvpr += pcs === null || pcs === void 0 ? void 0 : pcs.mvpr;
            if ((pcs === null || pcs === void 0 ? void 0 : pcs.color) === (pcs === null || pcs === void 0 ? void 0 : pcs.replay.winningColor)) {
                statsObject.wins += 1;
            }
            else {
                statsObject.loss += 1;
            }
            return statsObject;
        }, { shots: 0, assists: 0, saves: 0, goals: 0, mvpr: 0, wins: 0, loss: 0 });
        const playerStatsAsString = `
\`\`\`
Record:  ${playerStats.wins}-${playerStats.loss}
Goals:   ${playerStats.goals}
Assists: ${playerStats.assists}
Saves:   ${playerStats.saves}
Shots:   ${playerStats.shots}
MVPR:    ${(playerStats.mvpr / replays.length).toFixed(2)}
\`\`\``;
        const salaryStr = salary ? " (" + (salary === null || salary === void 0 ? void 0 : salary.toFixed(1)) + ")" : "";
        return { name: `${playerName}${salaryStr}`, value: playerStatsAsString, inline: true };
    }
    createPlayerSeriesStats(replays) {
        let array = [];
        for (const replay of replays) {
            for (const pcs of replay.playerCoreStats.getItems()) {
                const p = array.find(p => p.playerId === pcs.player.id) ||
                    {
                        name: pcs.player.name,
                        playerId: pcs.player.id,
                        salary: pcs.player.salary,
                        teamName: pcs.player.team.name,
                        wins: 0,
                        losses: 0,
                        goals: 0,
                        assists: 0,
                        saves: 0,
                        shots: 0,
                        mvpr: 0,
                    };
                replay.winningColor === pcs.color ? p.wins += 1 : p.losses += 1;
                p.goals += pcs.goals;
                p.assists += pcs.assists;
                p.saves += pcs.saves;
                p.shots += pcs.shots;
                p.mvpr += pcs.mvpr / replays.length;
                array = array.filter(o => o.playerId !== p.playerId);
                array.push(p);
            }
        }
        return array;
    }
    async getScrimReportCard(series, replays, scrimType) {
        var _a;
        const reportCard = await this.discordEmbedService.getGenericEmbed(`${series.scrim ? "Scrim" : "Series"} Results`, "", series.league);
        reportCard.addField("Scrim Type", await this.brandingService.toProperCase((0, ScrimType_1.scrimTypeToString)(scrimType)));
        const pcs = replays[0].playerCoreStats.getItems().sort((s1, s2) => {
            return Number(s1.color < s2.color);
        });
        const embedData = pcs.map(pcs => this.getPlayerStats(pcs.player.name, pcs.player.id, replays));
        if (((_a = series.scrim) === null || _a === void 0 ? void 0 : _a.mode) === Mode_1.Mode.DOUBLES) {
            embedData.splice(2, 0, { name: Unicode_1.Unicode.ZERO_WIDTH_SPACE, value: Unicode_1.Unicode.ZERO_WIDTH_SPACE, inline: true });
            embedData.push({ name: Unicode_1.Unicode.ZERO_WIDTH_SPACE, value: Unicode_1.Unicode.ZERO_WIDTH_SPACE, inline: true });
        }
        reportCard.addFields(this.getScrimGameResults(replays), { name: Unicode_1.Unicode.BLANK, value: "**Player Statistics**" }, ...embedData);
        return reportCard;
    }
    async getSeriesResults(replays) {
        const results = replays.map(r => r.winningTeam); //now I have [Sharks, Sharks, Pandas, Sharks, Pandas] type thing
        const team1 = replays[0].teamStats[0].team;
        const team2 = replays[0].teamStats[1].team;
        const team1Count = results.filter(r => r === (team1 === null || team1 === void 0 ? void 0 : team1.name) || r === team1).length;
        const team2Count = results.filter(r => r === (team2 === null || team2 === void 0 ? void 0 : team2.name) || r === team2).length;
        let resultsObj;
        if (!team1 || !team2) {
            await this.ls.error(`Series ID: ${replays[0].series.id} has an undefined team`, "UNDEFINED TEAM IN LEAGUE MATCH");
            throw new Error("Undefined Team in League Match");
        }
        if (team1Count > team2Count) {
            resultsObj = {
                winningTeam: team1,
                winningGameScore: team1Count,
                losingTeam: team2,
                losingTeamScore: team2Count
            };
            return resultsObj;
        }
        else {
            resultsObj = {
                winningTeam: team2,
                winningGameScore: team2Count,
                losingTeam: team1,
                losingTeamScore: team1Count
            };
            return resultsObj;
        }
    }
    playerSeriesStatsToField(pss) {
        const playerStatsAsString = `
\`\`\`
Record:  ${pss.wins}-${pss.losses}
Goals:   ${pss.goals}
Assists: ${pss.assists}
Saves:   ${pss.saves}
Shots:   ${pss.shots}
MVPR:    ${pss.mvpr.toFixed(2)}
\`\`\``;
        const salaryStr = " (" + pss.salary.toFixed(1) + ")";
        return { name: `${pss.name}${salaryStr}`, value: playerStatsAsString, inline: true };
    }
    async getLeagueReportCard(series, replays) {
        const results = await this.getSeriesResults(replays);
        if (!results.winningTeam || !results.losingTeam) {
            throw new Error("Either the winning or losing team is not real");
        }
        const reportCard = await this.discordEmbedService.getTeamEmbed(results.winningTeam.name);
        reportCard.setTitle(`${results.winningTeam.name} ${results.winningGameScore}-${results.losingTeamScore} ${results.losingTeam.name}`)
            .setDescription(`**${await this.brandingService.toProperCase(series.league.toString())} League ${await this.brandingService.toProperCase(series.mode.toString())}**`);
        const allPlayerStats = this.createPlayerSeriesStats(replays);
        const winningTeamEmbed = allPlayerStats.filter(s => { var _a; return s.teamName === ((_a = results.winningTeam) === null || _a === void 0 ? void 0 : _a.name); }).map(p => this.playerSeriesStatsToField(p));
        const losingTeamEmbed = allPlayerStats.filter(s => { var _a; return s.teamName === ((_a = results.losingTeam) === null || _a === void 0 ? void 0 : _a.name); }).map(p => this.playerSeriesStatsToField(p));
        const winTeamBlank = (-1 * winningTeamEmbed.length) % 3;
        const lossTeamBlank = (-1 * losingTeamEmbed.length) % 3;
        for (let w = 0; w < winTeamBlank; w++) {
            winningTeamEmbed.push({
                name: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                value: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                inline: true
            });
        }
        for (let l = 0; l < lossTeamBlank; l++) {
            losingTeamEmbed.push({
                name: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                value: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                inline: true
            });
        }
        winningTeamEmbed.unshift({ value: `**${results.winningTeam.name}**`, name: Unicode_1.Unicode.ZERO_WIDTH_SPACE });
        losingTeamEmbed.unshift({ value: `**${results.losingTeam.name}**`, name: Unicode_1.Unicode.ZERO_WIDTH_SPACE });
        reportCard.addFields(this.getLeagueGameResults(replays), ...winningTeamEmbed, ...losingTeamEmbed);
        return reportCard;
    }
    async getConfirmationSummary(replays) {
        const results = await this.getSeriesResults(replays);
        if (!results.winningTeam || !results.losingTeam) {
            throw new Error("Either the winning or losing team is not real");
        }
        const reportCard = await this.discordEmbedService.getTeamEmbed(results.winningTeam.name);
        reportCard.setTitle(`${results.winningTeam.name} (${results.winningGameScore})-(${results.losingTeamScore}) ${results.losingTeam.name}`);
        const allPlayerStats = this.createPlayerSeriesStats(replays);
        const winningTeamEmbed = allPlayerStats.filter(s => { var _a; return s.teamName === ((_a = results.winningTeam) === null || _a === void 0 ? void 0 : _a.name); }).map(p => this.playerSeriesStatsToField(p));
        const losingTeamEmbed = allPlayerStats.filter(s => { var _a; return s.teamName === ((_a = results.losingTeam) === null || _a === void 0 ? void 0 : _a.name); }).map(p => this.playerSeriesStatsToField(p));
        const winTeamBlank = (-1 * winningTeamEmbed.length) % 3;
        const lossTeamBlank = (-1 * losingTeamEmbed.length) % 3;
        for (let w = 0; w < winTeamBlank; w++) {
            winningTeamEmbed.push({
                name: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                value: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                inline: true
            });
        }
        for (let l = 0; l < lossTeamBlank; l++) {
            losingTeamEmbed.push({
                name: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                value: Unicode_1.Unicode.ZERO_WIDTH_SPACE,
                inline: true
            });
        }
        winningTeamEmbed.unshift({ value: results.winningTeam.name, name: Unicode_1.Unicode.ZERO_WIDTH_SPACE });
        losingTeamEmbed.unshift({ value: results.losingTeam.name, name: Unicode_1.Unicode.ZERO_WIDTH_SPACE });
        reportCard.addFields(this.getLeagueGameResults(replays), ...winningTeamEmbed, ...losingTeamEmbed);
        return reportCard;
    }
    async getReportCard(seriesId) {
        var _a;
        const series = await this.seriesService.getSeriesById(seriesId, true);
        const replays = await series.replays.getItems();
        const fixture = series.fixture;
        if (fixture) {
            const returnEmbed = await this.getLeagueReportCard(series, replays);
            return returnEmbed;
        }
        else { //this do be a scrim  tho.
            const scrimType = (_a = series.scrim) === null || _a === void 0 ? void 0 : _a.type;
            const returnEmbed = await this.getScrimReportCard(series, replays, scrimType);
            return returnEmbed;
        }
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], ReportCardsService.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], ReportCardsService.prototype, "seriesService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ReportCardsService.prototype, "discordEmbedService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], ReportCardsService.prototype, "ts", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ReportCardsService.prototype, "ls", void 0);
ReportCardsService = __decorate([
    (0, inversify_1.injectable)()
], ReportCardsService);
exports.ReportCardsService = ReportCardsService;
