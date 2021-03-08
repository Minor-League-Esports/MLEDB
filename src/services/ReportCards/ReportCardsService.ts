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
                message += `${playersByTeam[Color.ORANGE].map(p => p.name).join(" ")}`;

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

                statsObject.goals += pcs?.goals;
                statsObject.assists += pcs?.assists;
                statsObject.saves += pcs?.saves;
                statsObject.shots += pcs?.shots;
                statsObject.mvpr += pcs?.mvpr;
                return statsObject;
            },{shots:0,assists:0,saves:0,goals:0,mvpr:0}
        );
        const playerStatsAsString = `
\`\`\`
Shots:   ${playerStats.shots}
Assists: ${playerStats.assists}
Saves:   ${playerStats.saves}
Goals:   ${playerStats.goals}
MVPR:    ${(playerStats.mvpr/replays.length).toFixed(2)}
\`\`\``;
        return {name: playerName, value: playerStatsAsString, inline: true};
    }

    async getReportCard(seriesId: number): Promise<MessageEmbed> {
        const series = await this.seriesService.getSeriesById(seriesId, true);
        const replays = await series.replays.getItems();
        const reportCard = await this.discordEmbedService.getGenericEmbed("Scrim Results", "", series.league);
        const scrimType = series.scrim?.type;
        if (scrimType) {
            reportCard.addField(await this.brandingService.toProperCase(scrimTypeToString(scrimType)), Unicode.BLANK);
        }
        reportCard.addFields(
            this.addGameResults(replays),
            {name:"Player Statistics",value:Unicode.BLANK},
            ...replays[0].playerCoreStats.getItems().map(pcs => this.addPlayerStats(pcs.player.name,pcs.player.id,replays)),
        );
        return reportCard;
    }

}