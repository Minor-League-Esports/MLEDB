import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import { IPlayerService } from "./PlayerService";
import { inject, injectable } from "inversify";
import { TYPES } from "../types";
import { MikroORM, Populate } from "@mikro-orm/core";
import { PlayerAccountInput, PlayerAccountQuery } from "../../models/db/PlayerAccount/PlayerAccount.inputs";
import { Platform } from "../../models/db/Enums/Platform";
import { EntityManager } from "@mikro-orm/postgresql";
import { IPsyonixService } from "../Psyonix/PsyonixService";
import { ILogService } from "../Log/LogService";

export interface IPlayerAccountService {
    getPlayerAccountById(id: number, populate?: Populate<PlayerAccount>): Promise<PlayerAccount>;

    getAllPlayerAccounts(populate?: Populate<PlayerAccount>): Promise<Array<PlayerAccount>>;

    getPlayerAccountsByMLEID(mleid: number): Promise<Array<PlayerAccount>>;

    getPlayerAccountsByDiscordId(discordId: string): Promise<Array<PlayerAccount>>;

    getPlayerAccountsByPlatform(platform: Platform, populate?: Populate<PlayerAccount>): Promise<Array<PlayerAccount>>;

    getPlayerAccountByTrackerLink(trackerLink: string, populate?: Populate<PlayerAccount>): Promise<PlayerAccount>;

    getPlayerAccountByPlatformAndPlatformId(
        platform: Platform,
        platformId: string,
        populate?: boolean
    ): Promise<PlayerAccount>;

    createPlayerAccount(input: PlayerAccountInput): Promise<PlayerAccount>;

    updatePlayerAccount(input: PlayerAccountInput, id: number): Promise<PlayerAccount>;

    getPlayerAccounts(q: PlayerAccountQuery, populate?: Populate<PlayerAccount>): Promise<Array<PlayerAccount>>;

    getPlayerAccountByPlatformId(platformId: string, populate?: Populate<PlayerAccount>): Promise<PlayerAccount>;
}

@injectable()
export class PlayerAccountService implements IPlayerAccountService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.PsyonixService) psyonixService: IPsyonixService;
    @inject(TYPES.LogService) ls: ILogService;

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
        return this.orm.em.find(PlayerAccount, { platform: platform } as any, {
            populate,
        });
    }

    async getPlayerAccountByTrackerLink(trackerLink: string, populate = false): Promise<PlayerAccount> {
        return this.orm.em.findOne(PlayerAccount, <any>{ tracker: trackerLink }, {
            populate,
        });
    }

    async getPlayerAccountByPlatformAndPlatformId(
        platform: Platform,
        platformId: string,
        populate = false
    ): Promise<PlayerAccount> {
        return this.orm.em.findOne(PlayerAccount, <any>{ platformID: platformId, platform: platform }, { populate });
    }

    async createPlayerAccount(input: PlayerAccountInput): Promise<PlayerAccount> {
        const playerAccount = new PlayerAccount(input);

        // For non-Steam accounts, try to get account from Psyonix to confirm capitalization for console players
        // Don't do this for Epic accounts, since we need their platformId to be the Epic ID
        if (![Platform.STEAM, Platform.EPIC].includes(playerAccount.platform)) {
            const psyonixApiResponse = await this.psyonixService.getResponseByPlayerAccounts(playerAccount.platform, [
                playerAccount,
            ]);
            await this.ls.log(`Response: ${psyonixApiResponse}`);
            if (!psyonixApiResponse.users.length) {
                this.ls.error(
                    `Error adding playerAccount, PsyonixService said account doesn't exist, platformId=${playerAccount.platformId}`
                );
                throw new Error(
                    `Error adding playerAccount, PsyonixService said account doesn't exist, platformId=${playerAccount.platformId}`
                );
            }

            playerAccount.platformId = psyonixApiResponse.users[0].userName;
        }

        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }

    async updatePlayerAccount(input: PlayerAccountInput, id: number): Promise<PlayerAccount> {
        let playerAccount = await this.orm.em.findOneOrFail(PlayerAccount, {
            id,
        });
        playerAccount = Object.assign(playerAccount, input);
        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }

    async getPlayerAccountByPlatformId(
        platformId: string,
        ignoreCase = false,
        populate = false
    ): Promise<PlayerAccount> {
        // If ignoring case, find platformId without case insensitively (except if we're on steam, then find exact, because those are numbers)
        if (ignoreCase && !/^\d+$/.test(platformId)) {
            const qb = (this.orm.em as EntityManager).createQueryBuilder(PlayerAccount);
            qb.select("*").where({ "lower(platform_id)": platformId.toLowerCase() }).limit(1);

            return qb.execute("get");
        } else {
            return this.orm.em.findOneOrFail(PlayerAccount, { platformId }, { populate });
        }
    }
}
