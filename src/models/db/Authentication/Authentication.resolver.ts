import {AuthenticationError, ExpressContext} from "apollo-server-express";
import superagent from "superagent";
import {Arg, Authorized, Ctx, Mutation, Query, Resolver} from "type-graphql";
import {sign} from "jsonwebtoken";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {AuthStatus} from "../../Enums/db/AuthStatus";
import {IPlayerService} from "../../../services/Player/PlayerService";

@Resolver()
export class AuthenticationResolver {
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Authorized()
    @Query(() => String, {nullable: true})
    async authTier(@Ctx() ctx: ExpressContext): Promise<string> {
        return (await this.authService.getPermissionLevelByDiscordId((<any>ctx).user.discordId)).toString();
    }


    @Query(() => AuthStatus)
    async authStatus(@Ctx() ctx: ExpressContext): Promise<AuthStatus> {
        const user: any = (<any>ctx).user;
        if (!user) {
            return AuthStatus.NONE;
        } else if (user.exp < (new Date().getTime() / 1000)) {
            return AuthStatus.EXPIRED;
        } else {
            return AuthStatus.VALID;
        }
    }

    @Mutation(() => String)
    async login(@Arg("discordCode") discordCode: string): Promise<string | Error> {
        try {

            const tokenResponse = await superagent.post("https://discord.com/api/v6/oauth2/token")
                .type("form")
                .send({
                    "client_id": process.env.discordClientId,
                    "client_secret": process.env.discordClientSecret,
                    "grant_type": "authorization_code",
                    "code": discordCode,
                    "redirect_uri": process.env.discordRedirectUri,
                    "scope": "identify"
                });
            if (!tokenResponse.body?.access_token) {
                throw new AuthenticationError("Authentication Error!");
            }

            const token = tokenResponse.body.access_token;
            const userResponse = await superagent.get("https://discord.com/api/v6/users/@me").set("Authorization", `Bearer ${token}`);

            const player = await this.playerService.getPlayerByDiscordId(userResponse.body.id, false);

            const jwt = sign({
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
        } catch (e) {
            return new AuthenticationError("Authentication Error!");
        }
    }

}