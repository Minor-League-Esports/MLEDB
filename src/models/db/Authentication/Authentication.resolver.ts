import { AuthenticationError, ExpressContext } from "apollo-server-express";
import superagent from "superagent";
import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from "type-graphql";
import { sign } from "jsonwebtoken";
import { IAuthenticationService } from "../../../services/Authentication/AuthenticationService";
import { TYPES } from "../../../services/types";
import { lazyInject } from "../../../services/inversify.config";
import { AuthStatus } from "../../Enums/db/AuthStatus";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { AuthenticationTier } from "../Enums/AuthenticationTier";
import { encode } from "js-base64";
import { PlayerAccountInput } from "../PlayerAccount/PlayerAccount.inputs";
import { Platform } from "../Enums/Platform";
import { IPlayerAccountService } from "../../../services/Player/PlayerAccountService";
import { GraphQLError } from "graphql";
import { ILogService } from "../../../services/Log/LogService";

@Resolver()
export class AuthenticationResolver {
    @lazyInject(TYPES.AuthenticationService)
    authService: IAuthenticationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.PlayerAccountService)
    playerAccountService: IPlayerAccountService;

    @Authorized()
    @Query(() => String, { nullable: true })
    async authTier(@Ctx() ctx: ExpressContext): Promise<string> {
        return (await this.authService.getPermissionLevelByDiscordId((<any>ctx).user.discordId)).toString();
    }

    @Query(() => AuthStatus)
    async authStatus(@Ctx() ctx: ExpressContext): Promise<AuthStatus> {
        const user: any = (<any>ctx).user;
        if (!user) {
            return AuthStatus.NONE;
        } else if (user.exp < new Date().getTime() / 1000) {
            return AuthStatus.EXPIRED;
        } else {
            return AuthStatus.VALID;
        }
    }

    @Mutation(() => String)
    async login(@Arg("discordCode") discordCode: string): Promise<string | Error> {
        try {
            const tokenResponse = await superagent.post("https://discord.com/api/v6/oauth2/token").type("form").send({
                client_id: process.env.discordClientId,
                client_secret: process.env.discordClientSecret,
                grant_type: "authorization_code",
                code: discordCode,
                redirect_uri: process.env.discordRedirectUri,
                scope: "identify",
            });
            if (!tokenResponse.body?.access_token) {
                throw new AuthenticationError("Authentication Error!");
            }

            const token = tokenResponse.body.access_token;
            const userResponse = await superagent
                .get("https://discord.com/api/v6/users/@me")
                .set("Authorization", `Bearer ${token}`);

            const player = await this.playerService.getPlayerByDiscordId(userResponse.body.id, false);

            const jwt = sign(
                {
                    access_token: token,
                    discordId: userResponse.body.id,
                    tier: await this.authService.getPermissionLevelByDiscordId(userResponse.body.id),
                    mleid: player.mleid,
                },
                "teehee",
                {
                    algorithm: "HS256",
                    expiresIn: tokenResponse.body.expires_in,
                }
            );

            // TODO: Cookie this?

            return jwt;
        } catch (e) {
            return new AuthenticationError("Authentication Error!");
        }
    }

    @Mutation(() => String)
    @Authorized(AuthenticationTier.PLAYER)
    async epicLink(@Arg("epicCode") epicCode: string, @Ctx() ctx: ExpressContext): Promise<string | Error> {
        try {
            if (!process.env.epicClientId) {
                throw new Error("Missing epic client id!");
            }
            const headerValue = encode(`${process.env.epicClientId}:${process.env.epicClientSecret}`);
            const tokenResponse = await superagent
                .post("https://api.epicgames.dev/epic/oauth/v1/token")
                .type("form")
                .set("Authorization", `Basic ${headerValue}`)
                .send({
                    grant_type: "authorization_code",
                    deployment_id: process.env.epicDeploymentId,
                    scope: "basic_profile",
                    code: epicCode,
                    redirect_uri: "",
                });
            const epicAccountId = tokenResponse.body.account_id;
            if (!epicAccountId) {
                throw new Error("No account id in epic response!");
            }

            const user: any = (<any>ctx).user;
            const player = await this.playerService.getPlayerByDiscordId(user.discordId);
            const account = new PlayerAccountInput();
            account.platform = Platform.EPIC;
            account.platformId = epicAccountId;
            account.player = player.id;
            try {
                await this.playerAccountService.createPlayerAccount(account);
            } catch (e) {
                await this.ls.log(e);
                return new GraphQLError("Epic account already exists!");
            }
            return "Epic account successfully linked!";
        } catch (e) {
            await this.ls.log(e);
            return new AuthenticationError("Authentication Error!");
        }
    }
}
