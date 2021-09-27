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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthenticationResolver = void 0;
const apollo_server_express_1 = require("apollo-server-express");
const superagent_1 = __importDefault(require("superagent"));
const type_graphql_1 = require("type-graphql");
const jsonwebtoken_1 = require("jsonwebtoken");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const AuthStatus_1 = require("../../Enums/db/AuthStatus");
const AuthenticationTier_1 = require("../Enums/AuthenticationTier");
const js_base64_1 = require("js-base64");
const PlayerAccount_inputs_1 = require("../PlayerAccount/PlayerAccount.inputs");
const Platform_1 = require("../Enums/Platform");
const graphql_1 = require("graphql");
let AuthenticationResolver = class AuthenticationResolver {
    async authTier(ctx) {
        return (await this.authService.getPermissionLevelByDiscordId(ctx.user.discordId)).toString();
    }
    async authStatus(ctx) {
        const user = ctx.user;
        if (!user) {
            return AuthStatus_1.AuthStatus.NONE;
        }
        else if (user.exp < (new Date().getTime() / 1000)) {
            return AuthStatus_1.AuthStatus.EXPIRED;
        }
        else {
            return AuthStatus_1.AuthStatus.VALID;
        }
    }
    async login(discordCode) {
        var _a;
        try {
            const tokenResponse = await superagent_1.default.post("https://discord.com/api/v6/oauth2/token")
                .type("form")
                .send({
                "client_id": process.env.discordClientId,
                "client_secret": process.env.discordClientSecret,
                "grant_type": "authorization_code",
                "code": discordCode,
                "redirect_uri": process.env.discordRedirectUri,
                "scope": "identify"
            });
            if (!((_a = tokenResponse.body) === null || _a === void 0 ? void 0 : _a.access_token)) {
                throw new apollo_server_express_1.AuthenticationError("Authentication Error!");
            }
            const token = tokenResponse.body.access_token;
            const userResponse = await superagent_1.default.get("https://discord.com/api/v6/users/@me").set("Authorization", `Bearer ${token}`);
            const player = await this.playerService.getPlayerByDiscordId(userResponse.body.id, false);
            const jwt = (0, jsonwebtoken_1.sign)({
                access_token: token,
                discordId: userResponse.body.id,
                tier: await this.authService.getPermissionLevelByDiscordId(userResponse.body.id),
                mleid: player.mleid
            }, "teehee", {
                algorithm: "HS256",
                expiresIn: tokenResponse.body.expires_in
            });
            // TODO: Cookie this?
            return jwt;
        }
        catch (e) {
            return new apollo_server_express_1.AuthenticationError("Authentication Error!");
        }
    }
    async epicLink(epicCode, ctx) {
        try {
            if (!process.env.epicClientId) {
                throw new Error("Missing epic client id!");
            }
            const headerValue = (0, js_base64_1.encode)(`${process.env.epicClientId}:${process.env.epicClientSecret}`);
            const tokenResponse = await superagent_1.default.post("https://api.epicgames.dev/epic/oauth/v1/token")
                .type("form")
                .set("Authorization", `Basic ${headerValue}`)
                .send({
                grant_type: "authorization_code",
                deployment_id: process.env.epicDeploymentId,
                scope: "basic_profile",
                code: epicCode,
                redirect_uri: ""
            });
            const epicAccountId = tokenResponse.body.account_id;
            if (!epicAccountId) {
                throw new Error("No account id in epic response!");
            }
            const user = ctx.user;
            const player = await this.playerService.getPlayerByDiscordId(user.discordId);
            const account = new PlayerAccount_inputs_1.PlayerAccountInput();
            account.platform = Platform_1.Platform.EPIC;
            account.platformId = epicAccountId;
            account.player = player.id;
            try {
                await this.playerAccountService.createPlayerAccount(account);
            }
            catch (e) {
                await this.ls.log(e);
                return new graphql_1.GraphQLError("Epic account already exists!");
            }
            return "Epic account successfully linked!";
        }
        catch (e) {
            await this.ls.log(e);
            return new apollo_server_express_1.AuthenticationError("Authentication Error!");
        }
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], AuthenticationResolver.prototype, "authService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], AuthenticationResolver.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], AuthenticationResolver.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], AuthenticationResolver.prototype, "playerAccountService", void 0);
__decorate([
    (0, type_graphql_1.Authorized)(),
    (0, type_graphql_1.Query)(() => String, { nullable: true }),
    __param(0, (0, type_graphql_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthenticationResolver.prototype, "authTier", null);
__decorate([
    (0, type_graphql_1.Query)(() => AuthStatus_1.AuthStatus),
    __param(0, (0, type_graphql_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthenticationResolver.prototype, "authStatus", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => String),
    __param(0, (0, type_graphql_1.Arg)("discordCode")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthenticationResolver.prototype, "login", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => String),
    (0, type_graphql_1.Authorized)(AuthenticationTier_1.AuthenticationTier.PLAYER),
    __param(0, (0, type_graphql_1.Arg)("epicCode")),
    __param(1, (0, type_graphql_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AuthenticationResolver.prototype, "epicLink", null);
AuthenticationResolver = __decorate([
    (0, type_graphql_1.Resolver)()
], AuthenticationResolver);
exports.AuthenticationResolver = AuthenticationResolver;
