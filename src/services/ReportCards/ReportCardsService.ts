import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {EmbedFieldData, MessageEmbed} from "discord.js";
import {IBrandingService} from "../Branding/BrandingService";
import {ISeriesService} from "../Series/SeriesService";
import {IDiscordEmbedService} from "../DiscordEmbedService/DiscordEmbedService";
import {scrimTypeToString} from "../../models/db/Enums/ScrimType";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {Color} from "../../models/db/Enums/Color";
import {Player} from "../../models/db/Player/Player.type";
import {Unicode} from "../../models/db/Enums/Unicode";
import {Mode} from "../../models/db/Enums/Mode";

export interface IReportCardsService {
    getReportCard(seriesId: number): Promise<MessageEmbed>;
}

type TeamAggregate<T> = {
    [Color.BLUE]: T,
    [Color.ORANGE]: T
};


@injectable()
export class ReportCardsService implements IReportCardsService {
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;
    @inject(TYPES.DiscordEmbedService) discordEmbedService: IDiscordEmbedService;

    private addGameResults(replays: SeriesReplay[]): EmbedFieldData {
        const teamsByGame = replays.reduce<string>(
            (message, replay) => {

                const playersByTeam: TeamAggregate<Array<Player>> = this.getPlayersByTeamFromReplay(replay);
                //TODO: Ping that player in discord
                message += `\`${playersByTeam[Color.BLUE].map(p => p.name).sort().join(" / ")}`;
                message += `  ${replay.teamStats.getItems().find(t => t.color === Color.BLUE)?.goals}-`;
                message += `${replay.teamStats.getItems().find(t => t.color === Color.ORANGE)?.goals}  `;
                message += `${playersByTeam[Color.ORANGE].map(p => p.name).sort().join(" / ")}\``;

                return message + "\n";
            }, ""
        );
        return {name: "Series Results", value: teamsByGame};
    }

    private getPlayersByTeamFromReplay(replay: SeriesReplay) {
        return replay.playerCoreStats.getItems().reduce<TeamAggregate<Array<Player>>>(
            (playersByTeam, psc) => {
                playersByTeam[psc.color].push(psc.player);
                return playersByTeam;
            }, {[Color.BLUE]: [], [Color.ORANGE]: []}
        );
    }

    private addPlayerStats(playerName: string ,playerId: number, replays: SeriesReplay[]): EmbedFieldData {
        let salary : number | undefined;
        const playerStats = replays.reduce<any>(
            (statsObject,replay) => {
                const pcs = replay.playerCoreStats.getItems().find(pcs => pcs.player.id === playerId);
                salary = pcs?.player.salary;

                statsObject.goals += pcs?.goals;
                statsObject.assists += pcs?.assists;
                statsObject.saves += pcs?.saves;
                statsObject.shots += pcs?.shots;
                statsObject.mvpr += pcs?.mvpr;
                if (pcs?.color === pcs?.replay.winningColor){
                    statsObject.wins+=1;
                }else{
                    statsObject.loss += 1;
                }
                return statsObject;
            },{shots:0,assists:0,saves:0,goals:0,mvpr:0,wins:0,loss:0}
        );
        const playerStatsAsString = `
\`\`\`
Record:  ${playerStats.wins}-${playerStats.loss}
Goals:   ${playerStats.goals}
Assists: ${playerStats.assists}
Saves:   ${playerStats.saves}
Shots:   ${playerStats.shots}
MVPR:    ${(playerStats.mvpr/replays.length).toFixed(2)}
\`\`\``;
        const salaryStr = salary ? " (" + salary?.toFixed(1) + ")" : "";
        return {name: `${playerName}${salaryStr})`, value: playerStatsAsString, inline: true};
    }

    async getReportCard(seriesId: number): Promise<MessageEmbed> {
        const series = await this.seriesService.getSeriesById(seriesId, true);
        const replays = await series.replays.getItems();
        const scrimType = series.scrim?.type;
        const reportCard = await this.discordEmbedService.getGenericEmbed(`${series.scrim ? "Scrim" : "Series"} Results`, "", series.league);
        if (scrimType) {
            reportCard.addField("Scrim Type", await this.brandingService.toProperCase(scrimTypeToString(scrimType)));
        }

        const pcs = replays[0].playerCoreStats.getItems().sort((s1, s2) => {
            return Number(s1.color < s2.color);
        });

        const embedData  = pcs.map(pcs => this.addPlayerStats(pcs.player.name,pcs.player.id,replays));

        if (series.scrim?.mode === Mode.DOUBLES){
            embedData.splice(2,0,{name:Unicode.ZERO_WIDTH_SPACE,value:Unicode.ZERO_WIDTH_SPACE,inline:true});
            embedData.push({name:Unicode.ZERO_WIDTH_SPACE,value:Unicode.ZERO_WIDTH_SPACE,inline:true});
        }
        reportCard.addFields(
            this.addGameResults(replays),
            {name:Unicode.BLANK,value:"**Player Statistics**"},
            ...embedData
        );
        return reportCard;
    }

}