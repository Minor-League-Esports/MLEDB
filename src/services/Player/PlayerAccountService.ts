import {PlayerAccount} from "../../models/PlayerAccount/PlayerAccount.type";
import {IPlayerService} from "./PlayerService";
import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {MikroORM} from "@mikro-orm/core";
import {PlayerAccountInput} from "../../models/PlayerAccount/PlayerAccount.inputs";
import {getORM} from "../../ORMFactory";

export interface IPlayerAccountService {
    getPlayerAccounts(mleid: number): Promise<PlayerAccount[]>
    getPlayerAccountsByDiscordId(discordId: string): Promise<PlayerAccount[]>
    getPlayerAccountByTrackerLink(trackerLink: string): Promise<PlayerAccount>
    createPlayerAccount(input: PlayerAccountInput): Promise<PlayerAccount>
    updatePlayerAccount(input: PlayerAccountInput, id: number): Promise<PlayerAccount>
}

@injectable()
export class PlayerAccountService implements IPlayerAccountService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerAccounts(mleid: number): Promise<PlayerAccount[]> {
        const player = await this.playerService.getPlayerByMLEID(mleid);
        const accounts = await player.accounts.init()
        return accounts.getItems();
    }

    async getPlayerAccountsByDiscordId(discordId: string): Promise<PlayerAccount[]>{
        const player = await this.playerService.getPlayerByDiscordId(discordId);
        const accounts = await player.accounts.init()
        return accounts.getItems();
    }

    async getPlayerAccountByTrackerLink(trackerLink: string): Promise<PlayerAccount> {
        return this.orm.em.findOne(PlayerAccount, <any>{tracker: trackerLink});
    }

    async createPlayerAccount(input: PlayerAccountInput): Promise<PlayerAccount>{
        const playerAccount = new PlayerAccount(input);
        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }

    async updatePlayerAccount(input: PlayerAccountInput, id: number): Promise<PlayerAccount>{
        let playerAccount = await this.orm.em.findOneOrFail(PlayerAccount, {id});
        playerAccount = Object.assign(playerAccount, input);
        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }
}