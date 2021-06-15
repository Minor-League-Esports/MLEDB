import { inject, injectable } from "inversify";
import { TYPES } from "../types";
import { EmbedFieldData, MessageEmbed } from "discord.js";
import { IBrandingService } from "../Branding/BrandingService";
import { ISeriesService } from "../Series/SeriesService";
import { IDiscordEmbedService } from "../DiscordEmbedService/DiscordEmbedService";
import { ScrimType, scrimTypeToString } from "../../models/db/Enums/ScrimType";
import { SeriesReplay } from "../../models/db/SeriesReplay/SeriesReplay.type";
import { Color } from "../../models/db/Enums/Color";
import { Player } from "../../models/db/Player/Player.type";
import { Unicode } from "../../models/db/Enums/Unicode";
import { Mode } from "../../models/db/Enums/Mode";
import { Series } from "../../models/db/Series/Series.type";
import { Team } from "../../models/db/Team/Team.type";
import { ITeamService } from "../Team/TeamService";
import { ILogService } from "../Log/LogService";

export interface IReportCardsService {
    getReportCard(seriesId: number): Promise<MessageEmbed>;

    getScrimReportCard(series: Series, replays: SeriesReplay[], scrimType: ScrimType): Promise<MessageEmbed>;

    getConfirmationSummary(replays: SeriesReplay[]): Promise<MessageEmbed>;

    getSeriesResults(replays: SeriesReplay[]): Promise<SeriesResults>;

    getPlayersByTeamFromReplay(replay: SeriesReplay): { [key in Color]: Array<Player> };
}

type TeamAggregate<T> = {
    [Color.BLUE]: T;
    [Color.ORANGE]: T;
};

type SeriesResults = {
    winningTeam: Team | undefined;
    winningGameScore: number;
    losingTeam: Team | undefined;
    losingTeamScore: number;
};

type PlayerSeriesStats = {
    name: string;
    playerId: number;
    salary: number;
    teamName: string;
    wins: number;
    losses: number;

    goals: number;
    assists: number;
    saves: number;
    shots: number;
    mvpr: number;
};

@injectable()
export class ReportCardsService implements IReportCardsService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;
    @inject(TYPES.DiscordEmbedService)
    discordEmbedService: IDiscordEmbedService;
    @inject(TYPES.TeamService) ts: ITeamService;
    @inject(TYPES.LogService) ls: ILogService;

    private getScrimGameResults(replays: SeriesReplay[]): EmbedFieldData {
        const teamsByGame = replays.reduce<string>((message, replay) => {
            const playersByTeam: TeamAggregate<Array<Player>> = this.getPlayersByTeamFromReplay(replay);
            message += `\`${playersByTeam[Color.BLUE]
                .map(p => p.name)
                .sort()
                .join(" / ")}`;
            message += `  ${replay.teamStats.getItems().find(t => t.color === Color.BLUE)?.goals}-`;
            message += `${replay.teamStats.getItems().find(t => t.color === Color.ORANGE)?.goals}  `;
            message += `${playersByTeam[Color.ORANGE]
                .map(p => p.name)
                .sort()
                .join(" / ")}\``;

            return message + "\n";
        }, "");
        return { name: "Series Results", value: teamsByGame };
    }

    private getLeagueGameResults(replays: SeriesReplay[]): EmbedFieldData {
        const gameByGame = replays.reduce<string>((message, replays) => {
            const teamStat = replays.teamStats.getItems().sort((a, b) => {
                if (!a.team || !b.team) {
                    throw new Error("There are no real teams on the series.");
                }
                return a.team?.name < b.team?.name ? -1 : 1;
            });
            message += "`" + teamStat[0].team?.name + " ";
            message += teamStat[0].goals + "-";
            message += teamStat[1].goals + " ";
            message += teamStat[1].team?.name + " @ ";
            const dt = replays.played.toLocaleString("en-US", {
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
            });
            message += dt;
            message += "`";

            return message + "\n";
        }, "");
        return { name: "**Series Results**", value: gameByGame };
    }

    getPlayersByTeamFromReplay(replay: SeriesReplay): { [key in Color]: Array<Player> } {
        return replay.playerCoreStats.getItems().reduce<TeamAggregate<Array<Player>>>(
            (playersByTeam, psc) => {
                playersByTeam[psc.color].push(psc.player);
                return playersByTeam;
            },
            { [Color.BLUE]: [], [Color.ORANGE]: [] }
        );
    }

    private getPlayerStats(playerName: string, playerId: number, replays: SeriesReplay[]): EmbedFieldData {
        let salary: number | undefined;
        const playerStats = replays.reduce<any>(
            (statsObject, replay) => {
                const pcs = replay.playerCoreStats.getItems().find(pcs => pcs.player.id === playerId);
                salary = pcs?.player.salary;

                statsObject.goals += pcs?.goals;
                statsObject.assists += pcs?.assists;
                statsObject.saves += pcs?.saves;
                statsObject.shots += pcs?.shots;
                statsObject.mvpr += pcs?.mvpr;
                if (pcs?.color === pcs?.replay.winningColor) {
                    statsObject.wins += 1;
                } else {
                    statsObject.loss += 1;
                }
                return statsObject;
            },
            {
                shots: 0,
                assists: 0,
                saves: 0,
                goals: 0,
                mvpr: 0,
                wins: 0,
                loss: 0,
            }
        );
        const playerStatsAsString = `
\`\`\`
Record:  ${playerStats.wins}-${playerStats.loss}
Goals:   ${playerStats.goals}
Assists: ${playerStats.assists}
Saves:   ${playerStats.saves}
Shots:   ${playerStats.shots}
MVPR:    ${(playerStats.mvpr / replays.length).toFixed(2)}
\`\`\``;
        const salaryStr = salary ? " (" + salary?.toFixed(1) + ")" : "";
        return {
            name: `${playerName}${salaryStr}`,
            value: playerStatsAsString,
            inline: true,
        };
    }

    private createPlayerSeriesStats(replays: SeriesReplay[]): PlayerSeriesStats[] {
        let array: PlayerSeriesStats[] = [];
        for (const replay of replays) {
            for (const pcs of replay.playerCoreStats.getItems()) {
                const p: PlayerSeriesStats = array.find(p => p.playerId === pcs.player.id) || {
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

                replay.winningColor === pcs.color ? (p.wins += 1) : (p.losses += 1);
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

    async getScrimReportCard(series: Series, replays: SeriesReplay[], scrimType: ScrimType): Promise<MessageEmbed> {
        const reportCard = await this.discordEmbedService.getGenericEmbed(
            `${series.scrim ? "Scrim" : "Series"} Results`,
            "",
            series.league
        );
        reportCard.addField("Scrim Type", await this.brandingService.toProperCase(scrimTypeToString(scrimType)));
        const pcs = replays[0].playerCoreStats.getItems().sort((s1, s2) => {
            return Number(s1.color < s2.color);
        });

        const embedData = pcs.map(pcs => this.getPlayerStats(pcs.player.name, pcs.player.id, replays));

        if (series.scrim?.mode === Mode.DOUBLES) {
            embedData.splice(2, 0, {
                name: Unicode.ZERO_WIDTH_SPACE,
                value: Unicode.ZERO_WIDTH_SPACE,
                inline: true,
            });
            embedData.push({
                name: Unicode.ZERO_WIDTH_SPACE,
                value: Unicode.ZERO_WIDTH_SPACE,
                inline: true,
            });
        }
        reportCard.addFields(
            this.getScrimGameResults(replays),
            { name: Unicode.BLANK, value: "**Player Statistics**" },
            ...embedData
        );
        return reportCard;
    }

    async getSeriesResults(replays: SeriesReplay[]): Promise<SeriesResults> {
        const results = replays.map(r => r.winningTeam); //now I have [Sharks, Sharks, Pandas, Sharks, Pandas] type thing

        const team1 = replays[0].teamStats[0].team;
        const team2 = replays[0].teamStats[1].team;

        const team1Count = results.filter(r => r === team1?.name || r === team1).length;
        const team2Count = results.filter(r => r === team2?.name || r === team2).length;

        let resultsObj: SeriesResults;

        if (!team1 || !team2) {
            await this.ls.error(
                `Series ID: ${replays[0].series.id} has an undefined team`,
                "UNDEFINED TEAM IN LEAGUE MATCH"
            );
            throw new Error("Undefined Team in League Match");
        }

        if (team1Count > team2Count) {
            resultsObj = {
                winningTeam: team1,
                winningGameScore: team1Count,
                losingTeam: team2,
                losingTeamScore: team2Count,
            };
            return resultsObj;
        } else {
            resultsObj = {
                winningTeam: team2,
                winningGameScore: team2Count,
                losingTeam: team1,
                losingTeamScore: team1Count,
            };
            return resultsObj;
        }
    }

    private playerSeriesStatsToField(pss: PlayerSeriesStats): EmbedFieldData {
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

        return {
            name: `${pss.name}${salaryStr}`,
            value: playerStatsAsString,
            inline: true,
        };
    }

    private async getLeagueReportCard(series: Series, replays: SeriesReplay[]): Promise<MessageEmbed> {
        const results = await this.getSeriesResults(replays);

        if (!results.winningTeam || !results.losingTeam) {
            throw new Error("Either the winning or losing team is not real");
        }

        const reportCard = await this.discordEmbedService.getTeamEmbed(results.winningTeam.name);
        reportCard
            .setTitle(
                `${results.winningTeam.name} ${results.winningGameScore}-${results.losingTeamScore} ${results.losingTeam.name}`
            )
            .setDescription(
                `**${await this.brandingService.toProperCase(
                    series.league.toString()
                )} League ${await this.brandingService.toProperCase(series.mode.toString())}**`
            );

        const allPlayerStats = this.createPlayerSeriesStats(replays);

        const winningTeamEmbed = allPlayerStats
            .filter(s => s.teamName === results.winningTeam?.name)
            .map(p => this.playerSeriesStatsToField(p));
        const losingTeamEmbed = allPlayerStats
            .filter(s => s.teamName === results.losingTeam?.name)
            .map(p => this.playerSeriesStatsToField(p));

        const winTeamBlank = (-1 * winningTeamEmbed.length) % 3;
        const lossTeamBlank = (-1 * losingTeamEmbed.length) % 3;

        for (let w = 0; w < winTeamBlank; w++) {
            winningTeamEmbed.push({
                name: Unicode.ZERO_WIDTH_SPACE,
                value: Unicode.ZERO_WIDTH_SPACE,
                inline: true,
            });
        }

        for (let l = 0; l < lossTeamBlank; l++) {
            losingTeamEmbed.push({
                name: Unicode.ZERO_WIDTH_SPACE,
                value: Unicode.ZERO_WIDTH_SPACE,
                inline: true,
            });
        }

        winningTeamEmbed.unshift({
            value: `**${results.winningTeam.name}**`,
            name: Unicode.ZERO_WIDTH_SPACE,
        });
        losingTeamEmbed.unshift({
            value: `**${results.losingTeam.name}**`,
            name: Unicode.ZERO_WIDTH_SPACE,
        });

        reportCard.addFields(this.getLeagueGameResults(replays), ...winningTeamEmbed, ...losingTeamEmbed);

        return reportCard;
    }

    async getConfirmationSummary(replays: SeriesReplay[]): Promise<MessageEmbed> {
        const results = await this.getSeriesResults(replays);

        if (!results.winningTeam || !results.losingTeam) {
            throw new Error("Either the winning or losing team is not real");
        }

        const reportCard = await this.discordEmbedService.getTeamEmbed(results.winningTeam.name);
        reportCard.setTitle(
            `${results.winningTeam.name} (${results.winningGameScore})-(${results.losingTeamScore}) ${results.losingTeam.name}`
        );

        const allPlayerStats = this.createPlayerSeriesStats(replays);

        const winningTeamEmbed = allPlayerStats
            .filter(s => s.teamName === results.winningTeam?.name)
            .map(p => this.playerSeriesStatsToField(p));
        const losingTeamEmbed = allPlayerStats
            .filter(s => s.teamName === results.losingTeam?.name)
            .map(p => this.playerSeriesStatsToField(p));

        const winTeamBlank = (-1 * winningTeamEmbed.length) % 3;
        const lossTeamBlank = (-1 * losingTeamEmbed.length) % 3;

        for (let w = 0; w < winTeamBlank; w++) {
            winningTeamEmbed.push({
                name: Unicode.ZERO_WIDTH_SPACE,
                value: Unicode.ZERO_WIDTH_SPACE,
                inline: true,
            });
        }

        for (let l = 0; l < lossTeamBlank; l++) {
            losingTeamEmbed.push({
                name: Unicode.ZERO_WIDTH_SPACE,
                value: Unicode.ZERO_WIDTH_SPACE,
                inline: true,
            });
        }

        winningTeamEmbed.unshift({
            value: results.winningTeam.name,
            name: Unicode.ZERO_WIDTH_SPACE,
        });
        losingTeamEmbed.unshift({
            value: results.losingTeam.name,
            name: Unicode.ZERO_WIDTH_SPACE,
        });

        reportCard.addFields(this.getLeagueGameResults(replays), ...winningTeamEmbed, ...losingTeamEmbed);

        return reportCard;
    }

    async getReportCard(seriesId: number): Promise<MessageEmbed> {
        const series = await this.seriesService.getSeriesById(seriesId, true);
        const replays = await series.replays.getItems();
        const fixture = series.fixture;
        if (fixture) {
            const returnEmbed = await this.getLeagueReportCard(series, replays);
            return returnEmbed;
        } else {
            //this do be a scrim  tho.
            const scrimType = series.scrim?.type as ScrimType;
            const returnEmbed = await this.getScrimReportCard(series, replays, scrimType);
            return returnEmbed;
        }
    }
}
