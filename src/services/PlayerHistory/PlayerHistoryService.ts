import {inject, injectable} from "inversify";
import {PlayerHistory} from "../../models/PlayerHistory/PlayerHistory.type";
import {PlayerHistoryQuery} from "../../models/PlayerHistory/PlayerHistory.inputs";
import {getORM} from "../../ORMFactory";
import {MikroORM} from "@mikro-orm/core";
import {TYPES} from "../types";


export interface IPlayerHistoryService {
    getPlayerHistories(q: PlayerHistoryQuery, populate?: boolean): Promise<Array<PlayerHistory>>
}

@injectable()
export class PlayerHistoryService implements IPlayerHistoryService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerHistories(q: PlayerHistoryQuery, populate?: boolean): Promise<Array<PlayerHistory>> {
        return this.orm.em.find(PlayerHistory, <any>q, {populate})
    }

}