import {AuthenticationError, ExpressContext} from "apollo-server-express";
import superagent from "superagent";
import {Arg, Authorized, Ctx, Mutation, Query, Resolver} from "type-graphql";
import {sign} from "jsonwebtoken";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";

@Resolver()
export class AuthenticationResolver {
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;

    @Authorized()
    @Query(()=>String, {nullable: true})
    async authTier(@Ctx() ctx: ExpressContext): Promise<string> {
        return (await this.authService.getPermissionLevelByDiscordId((<any>ctx).user.discordId)).toString();
    }


    @Mutation(() => String)
    async login(@Arg("discordCode") discordCode: string): Promise<string> {
        const tokenResponse = await superagent.post("https://discord.com/api/v6/oauth2/token")
            .type("form")
            .send({
                "client_id": "774099465077522452",
                "client_secret": "ps6-UyA7JAc8WV0r1M8YzQydfNrN_bSa",
                "grant_type": "authorization_code",
                "code": discordCode,
                "redirect_uri": "http://localhost:5000/oauth/discord",
                "scope": "identify"
            });
        if(!tokenResponse.body?.access_token) {
            throw new AuthenticationError("Authentication Error!");
        }

        const token = tokenResponse.body.access_token;
        const userResponse = await superagent.get("https://discord.com/api/v6/users/@me").set("Authorization", `Bearer ${token}`);



        const jwt = sign({
            access_token: token,
            discordId: userResponse.body.id,
            tier: await this.authService.getPermissionLevelByDiscordId(userResponse.body.id)
        }, "teehee", {
            algorithm: "HS256",
            expiresIn: tokenResponse.body.expires_in
        });

        // TODO: Cookie this?

        return jwt;
    }

}