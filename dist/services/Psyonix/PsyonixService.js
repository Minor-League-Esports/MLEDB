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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PsyonixService = void 0;
const inversify_1 = require("inversify");
const Platform_1 = require("../../models/db/Enums/Platform");
const types_1 = require("../types");
const PsyonixApiResponse_type_1 = require("../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type");
const superagent_1 = __importDefault(require("superagent"));
let PsyonixService = class PsyonixService {
    /**
     * Get a Platform string formatted for Psyonix.
     * @param platform
     */
    async getPlatformCode(platform) {
        switch (platform) {
            case Platform_1.Platform.STEAM:
                return "steam";
            case Platform_1.Platform.PS4:
                return "ps4";
            case Platform_1.Platform.XBOX:
                return "xboxone";
            case Platform_1.Platform.EPIC:
                return "epic";
            default:
                return "";
        }
    }
    /**
     * Get an array of platformIds from an array of PlayerAccounts
     * @param accounts
     * @param forPsyonix
     */
    async getPlatformIds(accounts, forPsyonix = false) {
        return accounts.map(account => {
            if (account.platform === Platform_1.Platform.EPIC && forPsyonix) {
                return account.tracker.split("/")[6];
            }
            return account.platformId;
        });
    }
    /**
     * Get a single PsyonixApiResponse for up to 100 PlayerAccounts that share a platform.
     * Providing more than 100 responses will cause the Psyonix API to return an error instead of data.
     * The Psyonix API also returns an error if any 1 account provided does not work.
     */
    async getResponseByPlayerAccounts(platform, accounts) {
        var _a;
        const platformCode = await this.getPlatformCode(platform);
        const platformIds = await this.getPlatformIds(accounts, true);
        const response = await superagent_1.default.post(`https://api.rocketleague.com/api/v1/${platformCode}/playerskills/`)
            // by default, superagent throws an error on any failed request
            // superagent also treats all 4xx and 5xx codes as failures
            // we want to handle 400 codes ourself, 
            // so with ok(), we are specifying exactly which codes are "successes" for us
            // if the status is not ok, then this function is never exited because
            // superagent threw an error
            .ok(res => res.status === 200 || res.status === 400)
            .set("content-type", "application/json")
            .set("Authorization", (_a = process.env["psyonix_token"]) !== null && _a !== void 0 ? _a : "")
            .send({ player_ids: platformIds });
        // PsyonixApiResponseFactory expects an array for the body, 
        // but the PsyApi returns an object on 400 codes
        // So we're checking to ensure it's a 200 before sending it, 
        // and sending an empty array otherwise.
        const users = response.status === 200
            ? response.body.map(PsyonixApiResponse_type_1.PsyonixApiUserFactory)
            : [];
        return (0, PsyonixApiResponse_type_1.PsyonixApiResponseFactory)(platform, response.status, users);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], PsyonixService.prototype, "playerService", void 0);
PsyonixService = __decorate([
    (0, inversify_1.injectable)()
], PsyonixService);
exports.PsyonixService = PsyonixService;
