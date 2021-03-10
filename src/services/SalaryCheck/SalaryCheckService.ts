import { MikroORM } from "@mikro-orm/core";
import { inject, injectable } from "inversify";
import { Platform } from "../../models/db/Enums/Platform";
import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import { PsyonixApiResultInput } from "../../models/db/PsyonixApiResult/PsyonixApiResult.inputs";
import { PsyonixApiResult } from "../../models/db/PsyonixApiResult/PsyonixApiResult.type";
import { PsyonixApiResponse } from "../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { IArrayHelperService } from "../ArrayHelper/ArrayHelperService";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IPlayerService } from "../Player/PlayerService";
import { IPsyonixService } from "../Psyonix/PsyonixService";
import { TYPES } from "../types";

export interface ISalaryCheckService {
    getValidPlatforms(): Promise<Array<Platform>>;

    getPlatformAccounts(platform: Platform, num?: number): Promise<Array<Array<PlayerAccount>>>;

    getPlatformAccountsByMleid(platform: Platform, mleid: number, num?: number): Promise<Array<Array<PlayerAccount>>>;

    pingWithSplitOnFail(platform: Platform, array: Array<PlayerAccount>): Promise<void>;

    pingAllValidPlatforms(mleid?: number): Promise<void>;

    save(response: PsyonixApiResponse): Promise<void>;

    log(response: PsyonixApiResponse, accounts: Array<PlayerAccount>): Promise<void>;
}

@injectable()
export class SalaryCheckService implements ISalaryCheckService {
    @inject(TYPES.ArrayHelperService) arrayHelperService: IArrayHelperService;
    @inject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.PsyonixService) psyonixService: IPsyonixService;
    @inject(TYPES.ORM) orm: MikroORM;

    async getValidPlatforms(): Promise<Array<Platform>> {
        return [Platform.STEAM, Platform.PS4, Platform.XBOX];
    }

    /**
     * Get all PlayerAccounts for a platform, and split it into arrays of num or fewer.
     * num defaults to 100 because that's the most a Psyonix post will accept.
     */
    async getPlatformAccounts(platform: Platform, num = 100): Promise<Array<Array<PlayerAccount>>> {
        const accounts: Array<PlayerAccount> = await this.playerAccountService.getPlayerAccountsByPlatform(platform);
        const accountsArrays: Array<Array<PlayerAccount>> = await this.arrayHelperService.splitArrayUpTo(accounts, num);
        return accountsArrays;
    }

    /**
     * Get all PlayerAccounts for a platform associated with the provided MLEID, and split them into arrays of num or fewer.
     * num defaults to 100 because that's the most a Psyonix post will accept.
     */
    async getPlatformAccountsByMleid(platform: Platform, mleid: number, num = 100): Promise<Array<Array<PlayerAccount>>> {
        const player = await this.playerService.getPlayerByMLEID(mleid, true);
        await player.accounts.loadItems();

        const accounts = [];
        for (const account of player.accounts) {
            if (account.platform === platform) { accounts.push(account); }
        }

        const accountsArrays: Array<Array<PlayerAccount>> = await this.arrayHelperService.splitArrayUpTo(accounts, num);
        return accountsArrays;
    }

    /**
     * The array needs to be 100 or fewer in length.
     * This function is recursive if the provided array has a broken tracker in it.
     */
    async pingWithSplitOnFail(platform: Platform, accounts: Array<PlayerAccount>): Promise<void> {
        const psyonixApiResponse = await this.psyonixService.getResponseByPlayerAccounts(platform, accounts);

        switch (psyonixApiResponse.status) {

            // ping is successful, save the response
            case 200:
                this.save(psyonixApiResponse);
                return;

            // ping has at least 1 bad tracker in it
            // this falls through, because 400 codes have two outcomes: retry, or log and move on
            // retrys return before the fall-through
            case 400:
                // if there is more than 1 tracker in the array, split it and try again
                if (accounts.length > 1) {
                    const arr1 = accounts.splice(0, Math.ceil(accounts.length / 2));
                    const arr2 = accounts.splice(0, accounts.length);
                    this.pingWithSplitOnFail(platform, arr1);
                    this.pingWithSplitOnFail(platform, arr2);
                    return;
                }
                break;
        }

        // this.log(psyonixApiResponse, accounts);
    }

    /**
     * Check all accounts on all valid platforms a.k.a. "run salaries".
     * If MLEID is provided, only check that MLEID.
     */
    async pingAllValidPlatforms(mleid?: number): Promise<void> {
        for (const platform of await this.getValidPlatforms()) {
            const accountsArrays = mleid
                ? await this.getPlatformAccountsByMleid(platform, mleid)
                : await this.getPlatformAccounts(platform);
            for (const array of accountsArrays) {
                this.pingWithSplitOnFail(platform, array);
            }
        }
    }

    async save(response: PsyonixApiResponse): Promise<void> {

        /**
         * If I had to guess, saving a check probably looks like this:
         * 
         * for each PsyonixApiUser in PsyonixApiResponse
         * get the PlayerAccount associated with either the userId or userName
         * then save the PsyonixApiPlayerSkills to the PlayerAccount with a timestamp 
         */

        // TODO update PeakMMR field on player

        const apiResults: PsyonixApiResult[] = [];

        const {platform, users} = response;
        users.splice(1, users.length - 1); // TODO remove this after testing
        users.forEach(user => {
            const {userId, userName, playlists} = user;
            playlists.splice(1, playlists.length - 1); // TODO remove this after testing

            // Set platformId
            let platformId: string;
            if (platform === Platform.STEAM) {
                if (!userId)  throw new Error(`Missing userId when Platform STEAM, userId=${userId}, userName=${userName}`);
                else platformId = userId;
            } else {
                platformId = userName;
            }
            
            playlists.forEach(async playlist => {
                try {
                    const playerAccount = await this.playerAccountService.getPlayerAccountByPlatformId(platformId);
                    console.log(`${platformId} -> ${playerAccount.platformId}`)
                    const apiResult = new PsyonixApiResult({
                        playerAccount: playerAccount,
                        timestamp: new Date(),
                        playlist: playlist.playlist,
                        tier: playlist.tier,
                        division: playlist.division,
                        skill: playlist.skill,
                        matchesPlayed: playlist.matchesPlayed,
                        winStreak: playlist.winStreak,
                        sigma: playlist.sigma,
                        mu: playlist.mu
                    });
    
                    console.log('\n==================================================================================\n');
                    console.log(`Saving platform=${platform}, platformId='${platformId}', playlist=${playlist.playlist}`);
                    
                    apiResults.push(apiResult);
                } catch (e) {
                    console.log(`Skipping platformId='${platformId}' due to error: ` + e);
                }
            });
        });

        // await this.orm.em.persistAndFlush(apiResults);
        for (let i = 0; i < apiResults.length; i++) {
            await this.orm.em.persistAndFlush(apiResults[i]);
            console.log('Saved ' + apiResults[i].playerAccount.platformId);
        }

    }

    async log(response: PsyonixApiResponse, accounts?: Array<PlayerAccount>): Promise<void> {

        // TODO: log any response that isn't saved
        // likely depends on the discord logging framework

        console.log("You logged a salary check!");
        console.log(JSON.stringify(response, null, 2));
        if (accounts) { console.log(JSON.stringify(accounts, null, 2)); }
    }
}