import { MikroORM } from "@mikro-orm/core";
import { Player } from "../../models/Player/Player.type";
import { Team } from "../../models/Team/Team.type";
import { getORM } from "../../ORMFactory";

export interface IPlayerService {
    getPlayerByMLEID(mleid: number): Promise<Player>;
}

export class PlayerService implements IPlayerService {
    orm: MikroORM;

    constructor(){
        // TODO: Investigate the race condition that this might cause...
        (async () => {
            this.orm = await getORM();
        })()
    }

    async getPlayerByMLEID(mleid: number): Promise<Player> {
        return await this.orm.em.findOneOrFail(Player, {mleid});
    }

    async getPlayerByDiscordId(discordId: string): Promise<Player> {
        return await this.orm.em.findOneOrFail(Player, {discordId});
    }

}