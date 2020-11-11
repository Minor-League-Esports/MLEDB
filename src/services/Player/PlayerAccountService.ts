import {PlayerAccount} from "../../models/PlayerAccount/PlayerAccount.type";
import {IPlayerService} from "./PlayerService";
import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {MikroORM} from "@mikro-orm/core";

export interface IPlayerAccountService {
    getPlayerAccounts(mleid: number): Promise<PlayerAccount[]>
    getPlayerAccountsByDiscordId(discordId: string): Promise<PlayerAccount[]>
}

@injectable()
export class PlayerAccountService implements IPlayerAccountService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerAccounts(mleid: number): Promise<PlayerAccount[]> {
        const player = await this.playerService.getPlayerByMLEID(mleid);
        const accounts = await player.accounts.init()
        return accounts.getItems();
        return await this.orm.em.find(PlayerAccount, <any>{mleid});
    }
    async getPlayerAccountsByDiscordId(discordId: string): Promise<PlayerAccount[]>{
        const player = await this.playerService.getPlayerByDiscordId(discordId);
        const accounts = await player.accounts.init()
        return accounts.getItems();
    }

}