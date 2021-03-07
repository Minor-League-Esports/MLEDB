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
                message += `${playersByTeam[Color.BLUE].map(p => p.name).join(" ")} `;
                message += `${replay.teamStats.getItems().find(t => t.color === Color.BLUE)?.goals}-`;
                message += `${replay.teamStats.getItems().find(t => t.color === Color.ORANGE)?.goals} `;
                message += `${playersByTeam[Color.BLUE].map(p => p.name).join(" ")}`;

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
        const playerStats = replays.reduce<any>(
            (statsObject,replay) => {
                const pcs = replay.playerCoreStats.getItems().find(pcs => pcs.player.id === playerId);
                statsObject.shots += pcs?.shots;
                statsObject.assists += pcs?.assists;
                statsObject.saves += pcs?.saves;
                statsObject.goals += pcs?.goals;
                statsObject.mvpr += pcs?.mvpr;

            },{shots:0,assists:0,saves:0,goals:0,mvpr:0}
        );
        const playerStatsAsString = `Shots: ${playerStats.shots}\n
                                     Assists: ${playerStats.assists}\n
                                     Saves: ${playerStats.saves}\n
                                     Goals: ${playerStats.goals}\n
                                     MVPR: ${playerStats.mvpr/replays.length}`;
        return {name: playerName, value: playerStatsAsString, inline: true};
    }

    async getReportCard(seriesId: number): Promise<MessageEmbed> {
        console.log("before");
        const series = await this.seriesService.getSeriesById(seriesId, ["replays", "league", "scrim"]);
        console.log("after");
        const replays = await series.replays.getItems();
        console.log(replays.length); //TODO:remove
        const reportCard = await this.discordEmbedService.getGenericEmbed("Scrim Results", "", series.league);
        const scrimType = series.scrim?.type;

        if (scrimType) {
            reportCard.addField(scrimTypeToString(scrimType), "");
        }

        reportCard.addFields(
            this.addGameResults(replays),
            {name:"Player Statistics",value:""},
            replays.reduce<any>((c,v) => {
                c.push(...v.playerCoreStats.getItems().map(pcs => this.addPlayerStats(pcs.player.name,pcs.player.id,replays)));
                return c;
            },[])

        );
        return reportCard;
    }

}