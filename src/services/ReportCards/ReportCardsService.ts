import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {EmbedFieldData, MessageEmbed} from "discord.js";
import {IBrandingService} from "../Branding/BrandingService";
import {ISeriesService} from "../Series/SeriesService";
import {IDiscordEmbedService} from "../DiscordEmbedService/DiscordEmbedService";
import {ScrimType, scrimTypeToString} from "../../models/db/Enums/ScrimType";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {Color} from "../../models/db/Enums/Color";
import {Player} from "../../models/db/Player/Player.type";
import {Unicode} from "../../models/db/Enums/Unicode";
import {Mode} from "../../models/db/Enums/Mode";
import {Series} from "../../models/db/Series/Series.type";
import {Team} from "../../models/db/Team/Team.type";
import {ITeamService} from "../Team/TeamService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";

export interface IReportCardsService {
    getReportCard(seriesId: number): Promise<MessageEmbed>;
}

type TeamAggregate<T> = {
    [Color.BLUE]: T,
    [Color.ORANGE]: T
};

type SeriesResults = {
    winningTeam: Team | undefined;
    winningGameScore: number;
    losingTeam: Team | undefined;
    losingTeamScore: number;
}


@injectable()
export class ReportCardsService implements IReportCardsService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;
    @inject(TYPES.DiscordEmbedService) discordEmbedService: IDiscordEmbedService;
    @inject(TYPES.TeamService) ts: ITeamService
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

    private addScrimGameResults(replays: SeriesReplay[]): EmbedFieldData {
        const teamsByGame = replays.reduce<string>(
            (message, replay) => {

                const playersByTeam: TeamAggregate<Array<Player>> = this.getPlayersByTeamFromReplay(replay);
                message += `\`${playersByTeam[Color.BLUE].map(p => p.name).sort().join(" / ")}`;
                message += `  ${replay.teamStats.getItems().find(t => t.color === Color.BLUE)?.goals}-`;
                message += `${replay.teamStats.getItems().find(t => t.color === Color.ORANGE)?.goals}  `;
                message += `${playersByTeam[Color.ORANGE].map(p => p.name).sort().join(" / ")}\``;

                return message + "\n";
            }, ""
        );
        return {name: "Series Results", value: teamsByGame};
    }
    
    private addLeagueGameResults(replays: SeriesReplay[]): EmbedFieldData{
        const gameByGame = replays.reduce<string>(
            (message,replays) =>{
                const teamStat = replays.teamStats.getItems().sort((a,b) => {
                    if (!a.team || !b.team){
                        throw new Error("There are no real teams on the series.");
                    }
                    return a.team?.name < b.team?.name ? -1 : 1;
                });
                message += teamStat[0].team?.name+ " (";
                message += teamStat[0].goals+")-(";
                message += teamStat[1].goals+ ") ";
                message += teamStat[1].team?.name;

                return message + "\n";
            },""
        );
        return {name:"**Series Results**",value:gameByGame};
    }

    private getPlayersByTeamFromReplay(replay: SeriesReplay) {
        return replay.playerCoreStats.getItems().reduce<TeamAggregate<Array<Player>>>(
            (playersByTeam, psc) => {
                playersByTeam[psc.color].push(psc.player);
                return playersByTeam;
            }, {[Color.BLUE]: [], [Color.ORANGE]: []}
        );
    }

    private addPlayerStats(playerName: string, playerId: number, replays: SeriesReplay[]): EmbedFieldData {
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
            }, {shots: 0, assists: 0, saves: 0, goals: 0, mvpr: 0, wins: 0, loss: 0}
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
        return {name: `${playerName}${salaryStr}`, value: playerStatsAsString, inline: true};
    }

    private async getScrimReportCard(series: Series, replays: SeriesReplay[], scrimType: ScrimType): Promise<MessageEmbed> {
        const reportCard = await this.discordEmbedService.getGenericEmbed(`${series.scrim ? "Scrim" : "Series"} Results`, "", series.league);
        reportCard.addField("Scrim Type", await this.brandingService.toProperCase(scrimTypeToString(scrimType)));
        const pcs = replays[0].playerCoreStats.getItems().sort((s1, s2) => {
            return Number(s1.color < s2.color);
        });

        const embedData = pcs.map(pcs => this.addPlayerStats(pcs.player.name, pcs.player.id, replays));

        if (series.scrim?.mode === Mode.DOUBLES) {
            embedData.splice(2, 0, {name: Unicode.ZERO_WIDTH_SPACE, value: Unicode.ZERO_WIDTH_SPACE, inline: true});
            embedData.push({name: Unicode.ZERO_WIDTH_SPACE, value: Unicode.ZERO_WIDTH_SPACE, inline: true});
        }
        reportCard.addFields(
            this.addScrimGameResults(replays),
            {name: Unicode.BLANK, value: "**Player Statistics**"},
            ...embedData
        );
        return reportCard;
    }

    async getSeriesResults(series: Series): Promise<SeriesResults> {
        const replays = await series.replays.getItems();
        const results = replays.map(r => r.winningTeam); //now I have [Sharks, Sharks, Pandas, Sharks, Pandas] type thing


        const team1 = replays[0].teamStats[0].team;
        const team2 = replays[0].teamStats[1].team;

        const team1Count = results.filter(r => r === team1).length;
        const team2Count = results.filter(r => r === team2).length;


        let resultsObj: SeriesResults;

        if(!team1 || !team2){
            await this.dls.error(`Series ID: ${series.id} has an undefined team`, "UNDEFINED TEAM IN LEAGUE MATCH");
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
        } else {
            resultsObj = {
                winningTeam: team2,
                winningGameScore: team2Count,
                losingTeam: team1,
                losingTeamScore: team1Count
            };
            return resultsObj;
        }
    }

    private async getLeagueReportCard(series: Series, replays: SeriesReplay[]): Promise<MessageEmbed> {

        const results = await this.getSeriesResults(series);

        if(!results.winningTeam || !results.losingTeam){
            throw new Error("Either the winning or losing team is not real");
        }

        const reportCard = await this.discordEmbedService.getTeamEmbed(results.winningTeam.name);
        reportCard.setTitle(`${results.winningTeam.name} (${results.winningGameScore})-(${results.losingTeamScore}) ${results.losingTeam.name}`)
            .setDescription(`**${await this.brandingService.toProperCase(series.league.toString())} League**`);

        const pcs = replays[0].playerCoreStats.getItems().sort((s1, s2) => {
            if (!s1.player.team || !s1.player.team){
                throw new Error("There are no real teams on the series.");
            }
            return s1.player.team.name < s2.player.team.name ? -1 : 1;
        });

        const embedData = pcs.map(pcs => this.addPlayerStats(pcs.player.name,pcs.player.id,replays));

        if(series.mode === Mode.DOUBLES){
            embedData.splice(2, 0, {name: Unicode.ZERO_WIDTH_SPACE, value: Unicode.ZERO_WIDTH_SPACE, inline: true});
            embedData.push({name: Unicode.ZERO_WIDTH_SPACE, value: Unicode.ZERO_WIDTH_SPACE, inline: true});
        }

        embedData.splice(0, 0, {value:`**${pcs[0].player.team.name}**`,name:Unicode.ZERO_WIDTH_SPACE});
        embedData.splice(4,0, {value: `**${pcs[pcs.length - 1].player.team.name}**`,name: Unicode.ZERO_WIDTH_SPACE});


        reportCard.addFields(
            this.addLeagueGameResults(replays),
            ...embedData
        );

        return reportCard;
    }

    async getReportCard(seriesId: number): Promise<MessageEmbed> {
        const series = await this.seriesService.getSeriesById(seriesId, true);
        const replays = await series.replays.getItems();
        const scrimType = series.scrim?.type;
        if (scrimType) {
            const returnEmbed = await this.getScrimReportCard(series, replays, scrimType);
            return returnEmbed;
        } else {//this do be a leeg match tho.
            const returnEmbed = await this.getLeagueReportCard(series, replays);
            return returnEmbed;
        }


    }

}