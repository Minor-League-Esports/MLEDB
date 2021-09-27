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
exports.FixPlatformIdsCommand = void 0;
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const Platform_1 = require("../../../models/db/Enums/Platform");
const PlayerAccount_inputs_1 = require("../../../models/db/PlayerAccount/PlayerAccount.inputs");
class FixPlatformIdsCommand {
    async syncPlatformIds(message) {
        await this.ls.log("Syncing platformIds", message.author.tag, message.url);
        // Get all accounts for non-Steam platforms
        const accountsByPlatform = {
            [Platform_1.Platform.PS4]: await this.playerAccountService.getPlayerAccountsByPlatform(Platform_1.Platform.PS4),
            [Platform_1.Platform.XBOX]: await this.playerAccountService.getPlayerAccountsByPlatform(Platform_1.Platform.XBOX),
            [Platform_1.Platform.EPIC]: await this.playerAccountService.getPlayerAccountsByPlatform(Platform_1.Platform.EPIC)
        };
        for (const entry of Object.entries(accountsByPlatform)) {
            const [platform, accounts] = entry;
            for (const account of accounts) {
                const currPlatformId = account.platformId;
                // Hit Psyonix API one-by-one per account because their API is fucking terrible
                let response;
                try {
                    response = await this.psyonixService.getResponseByPlayerAccounts(platform, [account]);
                    if (!response.users || !response.users.length)
                        throw new Error();
                }
                catch (err) {
                    await this.ls.log(`Getting Psyonix user for platformId=\`${currPlatformId}\` failed`);
                    continue;
                }
                if (response.users.length > 1)
                    throw new Error("Psyonix API returned more than 1 user when we gave it 1 account, something is wrong");
                const psyonixUserName = response.users[0].userName;
                // If our platformId matches what Psyonix has, we don't need to fix anything, so skip
                if (currPlatformId === psyonixUserName)
                    continue;
                // Find player ignoring case
                const player = await this.playerAccountService.getPlayerAccountByPlatformId(psyonixUserName, true);
                // Set platformId to Psyonix userName
                const input = new PlayerAccount_inputs_1.PlayerAccountInput();
                Object.assign(input, player);
                input.platformId = psyonixUserName;
                await this.playerAccountService.updatePlayerAccount(input, player.id);
            }
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PsyonixService),
    __metadata("design:type", Object)
], FixPlatformIdsCommand.prototype, "psyonixService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], FixPlatformIdsCommand.prototype, "playerAccountService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], FixPlatformIdsCommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("syncPlatformIds"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Syncs `platformIds` for console players to `userNames` received from Psyonix",
        documentation: {
            verboseDescription: "Currently, when console players report accounts using a tracker link, we grab their userName from the end of the URL and set that as their platformId. This means that the userName can have any capitalization and still work in the URL, but Psyonix uses only the correct capitalization. This command takes all of our console (non-Steam) player accounts, asks Psyonix for the skill information for that account, and then sets that player's platformId to whatever Psyonix gave us (using the \"correct\" capitalization that their console username has)."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], FixPlatformIdsCommand.prototype, "syncPlatformIds", null);
exports.FixPlatformIdsCommand = FixPlatformIdsCommand;
