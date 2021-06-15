import { inject, injectable } from "inversify";
import { PlayerHistory } from "../../models/db/PlayerHistory/PlayerHistory.type";
import { PlayerHistoryQuery } from "../../models/db/PlayerHistory/PlayerHistory.inputs";
import { MikroORM, Populate } from "@mikro-orm/core";
import { TYPES } from "../types";

export interface IPlayerHistoryService {
    getPlayerHistories(q: PlayerHistoryQuery, populate?: Populate<PlayerHistory>): Promise<Array<PlayerHistory>>;
}

@injectable()
export class PlayerHistoryService implements IPlayerHistoryService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerHistories(q: PlayerHistoryQuery, populate = false): Promise<Array<PlayerHistory>> {
        return this.orm.em.find(PlayerHistory, <any>q, { populate });
    }
}
