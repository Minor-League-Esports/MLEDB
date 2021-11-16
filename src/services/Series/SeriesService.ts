import {inject, injectable} from "inversify";
import {Series} from "../../models/db/Series/Series.type";
import {SeriesInput, SeriesQuery} from "../../models/db/Series/Series.inputs";
import {TYPES} from "../types";
import {EntityData, MikroORM, Populate} from "@mikro-orm/core";
import { Team } from "../../models/db/Team/Team.type";
import { ISeriesReplayService } from "../SeriesReplay/SeriesReplayService";


export interface ISeriesService {
    getAllSeries(populate?: Populate<Series>): Promise<Array<Series>>;

    getSeriesById(id: number, populate?: Populate<Series>): Promise<Series>;

    getSeries(query: SeriesQuery, populate?: Populate<Series>): Promise<Array<Series>>;

    createSeries(data: SeriesInput): Promise<Series>;

    updateSeries(data: EntityData<Series>, id: number): Promise<Series>;

    getScheduledTime(data: Series): Date | undefined;

    getGamesWon(seriesId: number, team: Team): Promise<GamesWon>;

    getSeriesScoreStr(seriesId: number): Promise<string>;
}

export type GamesWon = {
    nonDummy: number,
    dummy: number
};

@injectable()
export class SeriesService implements ISeriesService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.SeriesReplayService) srs: ISeriesReplayService;

    async getAllSeries(populate = false): Promise<Array<Series>> {
        return this.orm.em.find(Series, {}, {populate});
    }

    async getSeriesById(id: number, populate: Populate<Series> = false): Promise<Series> {
        return this.orm.em.findOneOrFail(Series, {id}, {populate});
    }

    async getSeries(query: SeriesQuery, populate = false): Promise<Array<Series>> {
        return this.orm.em.find(Series, <any>query, {populate});
    }

    async createSeries(data: SeriesInput): Promise<Series> {
        const playerStats = new Series(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updateSeries(data: EntityData<Series>, id: number): Promise<Series> {
        let playerStats = await this.orm.em.findOneOrFail(Series, {id});
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    getScheduledTime(series: Series): Date | undefined {
        if (series.stream_event && series.stream_event.event_time) return series.stream_event.event_time;
        return series.scheduled_time;
    }

    async getGamesWon(seriesId: number, team: Team): Promise<GamesWon> {
        const replays = await this.srs.getSeriesReplays({series: seriesId});
        
        return replays.reduce((gamesWon, replay) => {
            const winningTeamName = typeof replay.winningTeam === "string" ? replay.winningTeam : replay.winningTeam?.name;

            if (winningTeamName === team.name) {
                if (replay.isDummy) {
                    return {
                        dummy: gamesWon.dummy + 1,
                        nonDummy: gamesWon.nonDummy
                    };
                } else {
                    return {
                        dummy: gamesWon.dummy,
                        nonDummy: gamesWon.nonDummy + 1
                    };
                }
            }
            else return gamesWon;
        }, { nonDummy: 0, dummy: 0});
    }

    async getSeriesScoreStr(seriesId: number): Promise<string> {
        const series = await this.getSeriesById(seriesId, ["fixture.home", "fixture.away"]);

        let outcomeStr: string | undefined;
        if (series.fixture) {
            const homeTeamGamesWon = await this.getGamesWon(seriesId, series.fixture.home);
            const awayTeamGamesWon = await this.getGamesWon(seriesId, series.fixture.away);
            console.log(homeTeamGamesWon);
            console.log(awayTeamGamesWon);
            const homeTeamDummies = homeTeamGamesWon.dummy;
            const homeTeamNonDummies = homeTeamGamesWon.nonDummy;
            const awayTeamDummies = awayTeamGamesWon.dummy;
            const awayTeamNonDummies = awayTeamGamesWon.nonDummy;
            const showDummies = homeTeamGamesWon.dummy || awayTeamGamesWon.dummy;

            const homeTeamScoreStr = `${showDummies
                ? `${homeTeamNonDummies} (${homeTeamDummies})`
                : homeTeamNonDummies}`;

            const awayTeamScoreStr = `${showDummies
                ? `(${awayTeamDummies}) ${awayTeamNonDummies}`
                : awayTeamNonDummies}`;

            outcomeStr = `${series.fixture.away.name} ${awayTeamScoreStr}-${homeTeamScoreStr} ${series.fixture.home.name}`;
        } else {
            throw new Error(`series with id=${seriesId} has no associated fixture`);
        }

        return outcomeStr;
    }
}