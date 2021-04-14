import {inject, injectable} from "inversify";
import {SalaryCap} from "../../models/db/SalaryCap/SalaryCap.type";
import {SalaryCapInput, SalaryCapQuery} from "../../models/db/SalaryCap/SalaryCap.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";
import {League} from "../../models/db/Enums/League";
import {Team} from "../../models/db/Team/Team.type";
import {Player} from "../../models/db/Player/Player.type";
import {Role} from "../../models/db/Enums/Role";


export interface ISalaryCapService {
    getAllSalaryCaps(populate?: Populate<SalaryCap>): Promise<Array<SalaryCap>>;

    getSalaryCapById(id: number, populate?: Populate<SalaryCap>): Promise<SalaryCap>;

    getSalaryCaps(query: SalaryCapQuery, populate?: Populate<SalaryCap>): Promise<Array<SalaryCap>>;

    createSalaryCap(data: SalaryCapInput): Promise<SalaryCap>;

    playersCountedForCap: number;

    updateSalaryCap(data: SalaryCapInput, id: number): Promise<SalaryCap>;

    getSalaryCapByLeague(league: League): Promise<number>;

    /**
     * Returns an array of every player currently counting against the cap.
     * If there are multiple players with the same salary at the end of the list, this is not guaranteed to always return the same players.
     */
    getCapHitPlayers(team: Team, league: League): Promise<Array<Player>>;

    /**
     * Returns the total salary of the 5 highest-salary players on a team.
     */
    getCapHit(team: Team, league: League): Promise<number>;

    /**
     * Returns a team's cap hit as if the provided player were on the team already.
     */
    getNewCapHit(team: Team, player: Player): Promise<number>;
}

@injectable()
export class SalaryCapService implements ISalaryCapService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllSalaryCaps(populate = false): Promise<Array<SalaryCap>> {
        return this.orm.em.find(SalaryCap, {}, {populate});
    }

    async getSalaryCapById(id: number, populate = false): Promise<SalaryCap> {
        return this.orm.em.findOneOrFail(SalaryCap, {id}, {populate});

    }

    async getSalaryCaps(query: SalaryCapQuery, populate = false): Promise<Array<SalaryCap>> {
        return this.orm.em.find(SalaryCap, <any>query, {populate});
    }

    async createSalaryCap(data: SalaryCapInput): Promise<SalaryCap> {
        const salaryCap = new SalaryCap(data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }

    async updateSalaryCap(data: SalaryCapInput, id: number): Promise<SalaryCap> {
        let salaryCap = await this.orm.em.findOneOrFail(SalaryCap, {id});
        salaryCap = Object.assign(salaryCap, data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }

    async getSalaryCapByLeague(league:League): Promise<number>{
        return (await this.orm.em.findOneOrFail(SalaryCap, {league})).maxSalary;
    }

    playersCountedForCap = 5;

    async getCapHitPlayers(team: Team, league: League): Promise<Array<Player>> {
        const leaguePlayers = team.players.getItems()
            .filter(p => p.league === league && p.role !== Role.NONE)
            .sort((a, b) => b.salary - a.salary);
        console.log(leaguePlayers.map(e => e.name));
        console.log(leaguePlayers.map(e => e.salary));
        const results = leaguePlayers.slice(0, this.playersCountedForCap);
        console.log(results.map(e => e.salary));
        return results;
    }

    async getCapHit(team: Team, league: League): Promise<number> {
        return (await this.getCapHitPlayers(team, league)).reduce((v, p) => v + p.salary, 0);
    }

    async getNewCapHit(team: Team, player: Player): Promise<number> {
        return [player, ...(await this.getCapHitPlayers(team, player.league))]
            .sort((a, b) => b.salary - a.salary)
            .slice(0, this.playersCountedForCap)
            .reduce((v, p) => v + p.salary, 0);
    }
}