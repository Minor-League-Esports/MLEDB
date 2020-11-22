import {GuardFunction} from "@typeit/discord";
import {AuthenticationTier} from "../../models/Enums/AuthenticationTier";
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
            const authorAuthTier = await this.authService.getPermissionLevelByDiscordId(message.author.id);
            console.log(authorAuthTier);
            console.log(minTier);
            if (authorAuthTier <= minTier) {
                await next();
            } else {
                await message.reply("Sorry, you aren't allowed to do that")
            }
        }
    }
}

const guard = new AuthGuard();
export const AuthenticationGuard: (minTier: AuthenticationTier) => GuardFunction<"message"> = guard.Init.bind(guard);
