import {GuardFunction} from "@typeit/discord";
import {AuthenticationTier} from "../../models/db/Enums/AuthenticationTier";
import {TYPES} from "../../services/types";
import {lazyInject} from "../../services/inversify.config";
import {IAuthenticationService} from "../../services/Authentication/AuthenticationService";

class AuthGuard {
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;

    Init(minTier: AuthenticationTier): GuardFunction<"message"> {
        return async (
            [message],
            client,
            next
        ) => {
            console.log("Authentication Guard is called!")
            try {
                const authorAuthTier = await this.authService.getPermissionLevelByDiscordId(message.author.id);
                if (authorAuthTier <= minTier) {
                    await next();
                } else {
                    await message.reply("Sorry, you aren't allowed to do that")
                }
            } catch (e) {
                console.log(e);
                await message.reply("An error has occurred.")
            }
        }
    }
}

const guard = new AuthGuard();
export const AuthenticationGuard: (minTier: AuthenticationTier) => GuardFunction<"message"> = guard.Init.bind(guard);
