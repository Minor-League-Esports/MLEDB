import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import { IPlayerService } from "./PlayerService";
import { inject, injectable } from "inversify";
import { TYPES } from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";
import { PlayerAccountInput, PlayerAccountQuery } from "../../models/db/PlayerAccount/PlayerAccount.inputs";
import { Platform } from "../../models/db/Enums/Platform";
import { EntityManager } from "@mikro-orm/postgresql";


export interface IPlayerAccountService {
    getPlayerAccountById(id: number, populate?: Populate<PlayerAccount>): Promise<PlayerAccount>;

    getAllPlayerAccounts(populate?: Populate<PlayerAccount>): Promise<Array<PlayerAccount>>;

    getPlayerAccountsByMLEID(mleid: number): Promise<Array<PlayerAccount>>;

    getPlayerAccountsByDiscordId(discordId: string): Promise<Array<PlayerAccount>>;

    getPlayerAccountsByPlatform(platform: Platform, populate?: Populate<PlayerAccount>): Promise<Array<PlayerAccount>>;

    getPlayerAccountByTrackerLink(trackerLink: string, populate?: Populate<PlayerAccount>): Promise<PlayerAccount>;

    getPlayerAccountByPlatformAndPlatformId(platform: Platform, platformId: string, populate?: boolean): Promise<PlayerAccount>;

    createPlayerAccount(input: PlayerAccountInput): Promise<PlayerAccount>;

    updatePlayerAccount(input: PlayerAccountInput, id: number): Promise<PlayerAccount>;

    getPlayerAccounts(q: PlayerAccountQuery, populate?: Populate<PlayerAccount>): Promise<Array<PlayerAccount>>;

    getPlayerAccountByPlatformId(platformId: string, populate?: boolean): Promise<PlayerAccount>;
}

@injectable()
export class PlayerAccountService implements IPlayerAccountService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllPlayerAccounts(populate = false): Promise<Array<PlayerAccount>> {
        return this.orm.em.find(PlayerAccount, {}, { populate });
    }

    async getPlayerAccounts(q: PlayerAccountQuery, populate = false): Promise<Array<PlayerAccount>> {
        return this.orm.em.find(PlayerAccount, Object.assign(q), { populate });
    }

    async getPlayerAccountById(id: number, populate = false): Promise<PlayerAccount> {
        return this.orm.em.findOneOrFail(PlayerAccount, { id }, { populate });
    }

    async getPlayerAccountsByMLEID(mleid: number): Promise<PlayerAccount[]> {
        const player = await this.playerService.getPlayerByMLEID(mleid, true);
        const accounts = await player.accounts.init();
        return accounts.getItems();
    }

    async getPlayerAccountsByDiscordId(discordId: string): Promise<PlayerAccount[]> {
        const player = await this.playerService.getPlayerByDiscordId(discordId);
        const accounts = await player.accounts.init();
        return accounts.getItems();
    }

    async getPlayerAccountsByPlatform(platform: Platform, populate = false): Promise<Array<PlayerAccount>> {
        return this.orm.em.find(PlayerAccount, { platform: platform } as any, { populate });
    }

    async getPlayerAccountByTrackerLink(trackerLink: string, populate = false): Promise<PlayerAccount> {
        return this.orm.em.findOne(PlayerAccount, <any>{ tracker: trackerLink }, { populate });
    }

    async getPlayerAccountByPlatformAndPlatformId(platform: Platform, platformId: string, populate = false): Promise<PlayerAccount> {
        return this.orm.em.findOne(PlayerAccount, <any>{platformID: platformId, platform: platform}, { populate} );
    }

    async createPlayerAccount(input: PlayerAccountInput): Promise<PlayerAccount> {
        const playerAccount = new PlayerAccount(input);
        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }

    async updatePlayerAccount(input: PlayerAccountInput, id: number): Promise<PlayerAccount> {
        let playerAccount = await this.orm.em.findOneOrFail(PlayerAccount, { id });
        playerAccount = Object.assign(playerAccount, input);
        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }

    async getPlayerAccountByPlatformId(platformId: string, populate = false): Promise<PlayerAccount> {
        // If platformId is all numbers (STEAM) find account by exact platformId
        if (/^\d+$/.test(platformId)) {
            return this.orm.em.findOneOrFail(PlayerAccount, { platformId }, { populate });
        }
        // Otherwise, find platform by case insensitive platformId
        else {
            const qb = (this.orm.em as EntityManager).createQueryBuilder(PlayerAccount);
            qb.select('*').where({ 'lower(platform_id)': platformId.toLowerCase() }).limit(1);
            
            return qb.execute('get');
        }
    }
}