import { inject, injectable } from "inversify";
import { Scrim } from "../../models/db/Scrim/Scrim.type";
import { ScrimInput, ScrimQuery } from "../../models/db/Scrim/Scrim.inputs";
import { TYPES } from "../types";
import { MikroORM, Populate } from "@mikro-orm/core";
import { Player } from "../../models/db/Player/Player.type";

export interface IScrimService {
    getAllScrim(populate?: Populate<Scrim>): Promise<Array<Scrim>>;

    getScrimById(id: number, populate?: Populate<Scrim>): Promise<Scrim>;

    getScrim(query: ScrimQuery, populate?: Populate<Scrim>): Promise<Array<Scrim>>;

    createScrim(data: ScrimInput): Promise<Scrim>;

    updateScrim(data: ScrimInput, id: number): Promise<Scrim>;

    getPlayersFromScrim(id: number): Promise<Array<Player>>;
}

@injectable()
export class ScrimService implements IScrimService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllScrim(populate = false): Promise<Array<Scrim>> {
        return this.orm.em.find(Scrim, {}, { populate });
    }

    async getScrimById(id: number, populate = false): Promise<Scrim> {
        return this.orm.em.findOneOrFail(Scrim, { id }, { populate });
    }

    async getScrim(query: ScrimQuery, populate = false): Promise<Array<Scrim>> {
        return this.orm.em.find(Scrim, <any>query, { populate });
    }

    async createScrim(data: ScrimInput): Promise<Scrim> {
        const scrim = new Scrim(data);
        await this.orm.em.persistAndFlush([scrim]);
        return scrim;
    }

    async updateScrim(data: ScrimInput, id: number): Promise<Scrim> {
        let scrim = await this.orm.em.findOneOrFail(Scrim, { id });
        scrim = Object.assign(scrim, data);
        await this.orm.em.persistAndFlush([scrim]);
        return scrim;
    }

    async getPlayersFromScrim(id: number): Promise<Array<Player>> {
        const scrim = await this.getScrimById(id, true);
        const players: Array<Player> = [];
        for (const replay of scrim.series.replays) {
            for (const pcs of replay.playerCoreStats) {
                if (!players.find(e => e.id === pcs.player.id)) {
                    players.push(pcs.player);
                }
            }
        }
        return players;
    }
}
