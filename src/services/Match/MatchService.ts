import { inject, injectable } from "inversify";
import { MatchInput, MatchQuery } from "../../models/db/Match/Match.inputs";
import { Match } from "../../models/db/Match/Match.type";
import { MikroORM, Populate } from "@mikro-orm/core";
import { TYPES } from "../types";

export interface IMatchService {
    getAllMatches(populate?: Populate<Match>): Promise<Array<Match>>;

    getMatchById(id: number, populate?: Populate<Match>): Promise<Match>;

    getMatches(query: MatchQuery, populate?: Populate<Match>): Promise<Array<Match>>;

    createMatch(data: MatchInput): Promise<Match>;

    updateMatch(data: MatchInput, id: number): Promise<Match>;
}

@injectable()
export class MatchService implements IMatchService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllMatches(populate = false): Promise<Array<Match>> {
        return this.orm.em.find(Match, {}, { populate });
    }

    async getMatchById(id: number, populate = false): Promise<Match> {
        return this.orm.em.findOneOrFail(Match, { id }, { populate });
    }

    async getMatches(query: MatchQuery, populate = false): Promise<Array<Match>> {
        return this.orm.em.find(Match, <any>query, { populate });
    }

    async createMatch(data: MatchInput): Promise<Match> {
        const match = new Match(data);
        await this.orm.em.persistAndFlush([match]);
        return match;
    }

    async updateMatch(data: MatchInput, id: number): Promise<Match> {
        let match = await this.orm.em.findOneOrFail(Match, { id });
        match = Object.assign(match, data);
        await this.orm.em.persistAndFlush([match]);
        return match;
    }
}
