import { MikroORM } from "@mikro-orm/core";
import { inject, injectable } from "inversify";
import { Platform } from "../../models/db/Enums/Platform";
import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import { PsyonixApiResult } from "../../models/db/PsyonixApiResult/PsyonixApiResult.type";
import { PsyonixApiResponse } from "../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { IArrayHelperService } from "../ArrayHelper/ArrayHelperService";
import { IDiscordLogService } from "../DiscordLog/DiscordLogService";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IPlayerService } from "../Player/PlayerService";
import { IPsyonixService } from "../Psyonix/PsyonixService";
import { TYPES } from "../types";

const PEAK_MMR_DISPARITY_THRESHOLD = 100;

export interface ISalaryCheckService {
    getValidPlatforms(): Promise<Array<Platform>>;

    getPlatformAccounts(platform: Platform, num?: number): Promise<Array<Array<PlayerAccount>>>;

    getPlatformAccountsByMleid(platform: Platform, mleid: number, num?: number): Promise<Array<Array<PlayerAccount>>>;

    pingWithSplitOnFail(platform: Platform, array: Array<PlayerAccount>): Promise<PsyonixApiResult[]>;

    pingAllValidPlatforms(mleid?: number): Promise<void>;

    getPsyonixApiResults(response: PsyonixApiResponse): Promise<PsyonixApiResult[]>;
}

@injectable()
export class SalaryCheckService implements ISalaryCheckService {
    @inject(TYPES.ArrayHelperService) arrayHelperService: IArrayHelperService;
    @inject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.PsyonixService) psyonixService: IPsyonixService;
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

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
    async pingWithSplitOnFail(platform: Platform, accounts: Array<PlayerAccount>): Promise<PsyonixApiResult[]> {
        const psyonixApiResponse = await this.psyonixService.getResponseByPlayerAccounts(platform, accounts);

        switch (psyonixApiResponse.status) {

            // Ping is successful, save the response
            case 200: {
                const apiResults = await this.getPsyonixApiResults(psyonixApiResponse);
                return apiResults;
            }
            // Ping has at least 1 broken platformId in it but we don't know which one
            // So, split the array into two halves and try again, eventually the broken platformIds will be isolated and logged when they fail
            case 400: {
                // If there is more than 1 account in the array, split it and try again
                if (accounts.length > 1) {
                    const arr1 = accounts.splice(0, Math.ceil(accounts.length / 2));
                    const arr2 = accounts.splice(0, accounts.length);

                    const apiResults1 = await this.pingWithSplitOnFail(platform, arr1);
                    const apiResults2 = await this.pingWithSplitOnFail(platform, arr2);
                    
                    return [...apiResults1, ...apiResults2];
                }
                // When we isolate a bad account, log
                else {
                    this.dls.warn(`Could not get ranked information from psyonix for account with platformId=${accounts[0].platformId}.`);
                    return [];
                }
            }
            default: return [];
        }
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

            await this.dls.log(`Getting PsyonixApiResults for ~${accountsArrays.length * 100} players on ${platform}`);

            for (const [i, array] of accountsArrays.entries()) {
                await this.dls.log(`Getting PsyonixApiResults for batch ${i+1}/${accountsArrays.length} on ${platform}`);

                const apiResults = await this.pingWithSplitOnFail(platform, array);

                // Split apiResults into chunks
                const len = apiResults.length;
                const chunkSize = 100;
                const chunks = [];
                while (apiResults.length) chunks.push(apiResults.splice(0, chunkSize));

                await this.dls.log(`Saving ${len} PsyonixApiResults in batches of size ${chunkSize}...`);

                // Save each chunk
                let totalSaved = 0;
                for (const chunk of chunks) {
                    await this.orm.em.persistAndFlush(chunk);
                    totalSaved += chunk.length;
                    await this.dls.log(`Saved ${totalSaved}/${len} PsyonixApiResults`);
                }

            }
            await this.dls.log(`Done saving PsyonixApiResults for ${platform}.`);
        }
        await this.dls.log("Done saving PsyonixApiResults.");
    }

    async getPsyonixApiResults(response: PsyonixApiResponse): Promise<PsyonixApiResult[]> {

        // TODO update PeakMMR field on player

        const apiResults: PsyonixApiResult[] = [];

        const {platform, users} = response;
        for (const user of users) {
            const {userId, userName, playlists} = user;

            // Set platformId
            let platformId: string;
            if (platform === Platform.STEAM) {
                if (!userId)  throw new Error(`Missing userId when Platform STEAM, userId=${userId}, userName=${userName}`);
                else platformId = userId;
            } else {
                platformId = userName;
            }
            
            let playerAccount;
            try {
                playerAccount = await this.playerAccountService.getPlayerAccountByPlatformId(platformId);
            } catch (e) {
                await this.dls.warn(`Error getting player account for platformId=${platformId}: ` + e);
                continue;
            }

            for (const playlist of playlists) {
                // If not 1s, 2s, or 3s -> don't save rank data
                if (![10, 11, 12].includes(playlist.playlist)) continue;

                // If 2s or 3s, and their playlist skill rating is higher than their PeakMMR, set PeakMMR to this playlist's skill rating
                const currPeakMMR = playerAccount.player.peakMMR;
                if ([11, 12].includes(playlist.playlist) && playlist.skill > currPeakMMR) {
                    // Check for disparity
                    const newPeakMMR = playlist.skill;
                    const diff = newPeakMMR - currPeakMMR;
                    if (diff > PEAK_MMR_DISPARITY_THRESHOLD) this.dls.warn(`name=${playerAccount.player.name}\nMLEID=${playerAccount.player.mleid}\nPeak MMR has increased by ${diff}, from ${currPeakMMR} to ${newPeakMMR} (playlist=${playlist.playlist})`, 'Peak MMR Disparity');

                    // Update peak MMR
                    playerAccount.player.peakMMR = newPeakMMR;
                }

                // Create apiResult for this player/playlist to save in the DB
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
                apiResults.push(apiResult);
            }
        }

        return apiResults;
    }
}