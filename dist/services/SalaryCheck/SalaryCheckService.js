"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalaryCheckService = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_1 = require("inversify");
const Platform_1 = require("../../models/db/Enums/Platform");
const PsyonixApiResult_type_1 = require("../../models/db/PsyonixApiResult/PsyonixApiResult.type");
const types_1 = require("../types");
let SalaryCheckService = class SalaryCheckService {
    async getValidPlatforms() {
        return [Platform_1.Platform.STEAM, Platform_1.Platform.PS4, Platform_1.Platform.XBOX];
    }
    /**
     * Get all PlayerAccounts for a platform, and split it into arrays of num or fewer.
     * num defaults to 100 because that's the most a Psyonix post will accept.
     */
    async getPlatformAccounts(platform, num = 100) {
        const accounts = await this.playerAccountService.getPlayerAccountsByPlatform(platform);
        const accountsArrays = await this.arrayHelperService.splitArrayUpTo(accounts, num);
        return accountsArrays;
    }
    /**
     * Get all PlayerAccounts for a platform associated with the provided MLEID, and split them into arrays of num or fewer.
     * num defaults to 100 because that's the most a Psyonix post will accept.
     */
    async getPlatformAccountsByMleid(platform, mleid, num = 100) {
        const player = await this.playerService.getPlayerByMLEID(mleid, true);
        await player.accounts.loadItems();
        const accounts = [];
        for (const account of player.accounts) {
            if (account.platform === platform) {
                accounts.push(account);
            }
        }
        const accountsArrays = await this.arrayHelperService.splitArrayUpTo(accounts, num);
        return accountsArrays;
    }
    /**
     * The array needs to be 100 or fewer in length.
     * This function is recursive if the provided array has a broken tracker in it.
     */
    async pingWithSplitOnFail(platform, accounts) {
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
                    this.ls.warn(`Could not get ranked information from psyonix for account with platformId=${accounts[0].platformId}.`);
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
    async pingAllValidPlatforms(mleid) {
        for (const platform of await this.getValidPlatforms()) {
            const accountsArrays = mleid
                ? await this.getPlatformAccountsByMleid(platform, mleid)
                : await this.getPlatformAccounts(platform);
            await this.ls.log(`Getting PsyonixApiResults for ~${accountsArrays.length * 100} players on ${platform}`);
            for (const [i, array] of accountsArrays.entries()) {
                await this.ls.log(`Getting PsyonixApiResults for batch ${i + 1}/${accountsArrays.length} on ${platform}`);
                const apiResults = await this.pingWithSplitOnFail(platform, array);
                // Split apiResults into chunks
                const len = apiResults.length;
                const chunkSize = 100;
                const chunks = [];
                while (apiResults.length)
                    chunks.push(apiResults.splice(0, chunkSize));
                await this.ls.log(`Saving ${len} PsyonixApiResults in batches of size ${chunkSize}...`);
                // Save each chunk
                let totalSaved = 0;
                for (const chunk of chunks) {
                    await this.orm.em.persistAndFlush(chunk);
                    totalSaved += chunk.length;
                    await this.ls.log(`Saved ${totalSaved}/${len} PsyonixApiResults`);
                }
            }
            await this.ls.log(`Done saving PsyonixApiResults for ${platform}.`);
        }
        await this.ls.log("Done saving PsyonixApiResults.");
    }
    async getPsyonixApiResults(response) {
        // TODO update PeakMMR field on player
        const apiResults = [];
        const { platform, users } = response;
        for (const user of users) {
            const { userId, userName, playlists } = user;
            // Set platformId
            let platformId;
            if (platform === Platform_1.Platform.STEAM) {
                if (!userId)
                    throw new Error(`Missing userId when Platform STEAM, userId=${userId}, userName=${userName}`);
                else
                    platformId = userId;
            }
            else {
                platformId = userName;
            }
            for (const playlist of playlists) {
                // If not 1s, 2s, or 3s -> don't save rank data
                if (![10, 11, 13].includes(playlist.playlist))
                    continue;
                let playerAccount;
                try {
                    playerAccount = await this.playerAccountService.getPlayerAccountByPlatformId(platformId);
                }
                catch (e) {
                    await this.ls.warn(`Error getting player account for platformId=${platformId}: ` + e);
                    continue;
                }
                // If 2s or 3s, and their playlist skill rating is higher than their PeakMMR, set PeakMMR to this playlist's skill rating
                if ([11, 12].includes(playlist.playlist) && playlist.skill > playerAccount.player.peakMMR) {
                    playerAccount.player.peakMMR = playlist.skill;
                }
                const apiResult = new PsyonixApiResult_type_1.PsyonixApiResult({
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
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ArrayHelperService),
    __metadata("design:type", Object)
], SalaryCheckService.prototype, "arrayHelperService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], SalaryCheckService.prototype, "playerAccountService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], SalaryCheckService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PsyonixService),
    __metadata("design:type", Object)
], SalaryCheckService.prototype, "psyonixService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], SalaryCheckService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], SalaryCheckService.prototype, "ls", void 0);
SalaryCheckService = __decorate([
    (0, inversify_1.injectable)()
], SalaryCheckService);
exports.SalaryCheckService = SalaryCheckService;
