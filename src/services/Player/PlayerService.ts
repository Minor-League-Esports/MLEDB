import { MikroORM } from "@mikro-orm/core";
import { Player } from "../../models/Player/Player.type";
import {inject, injectable} from "inversify";
import {TYPES} from "../types";

export interface IPlayerService {
    getPlayerByMLEID(mleid: number): Promise<Player>;
    getPlayerByDiscordId(discordId: string): Promise<Player>;
}

@injectable()
export class PlayerService implements IPlayerService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerByMLEID(mleid: number): Promise<Player> {
        return await this.orm.em.findOneOrFail(Player, { mleid });
    }

    async getPlayerByDiscordId(discordId: string): Promise<Player> {
        return await this.orm.em.findOneOrFail(Player, { discordId });
    }

}