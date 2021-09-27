import {GuardFunction} from "@typeit/discord";
import {AuthenticationTier} from "../../models/db/Enums/AuthenticationTier";
import {TYPES} from "../../services/types";
import {lazyInject} from "../../services/inversify.config";
import {IAuthenticationService} from "../../services/Authentication/AuthenticationService";
import {ILogService} from "../../services/Log/LogService";

class AuthGuard {
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    Init(minTier: AuthenticationTier): GuardFunction<"message"> {
        return async (
            [message],
            client,
            next
        ) => {
            try {
                const authorAuthTier = await this.authService.getPermissionLevelByDiscordId(message.author.id);
                if (authorAuthTier <= minTier) {
                    await next();
                }
            } catch (e) {
                if (!(e instanceof Error)) throw e;
                await this.ls.warn(e.message);
            }
        };
    }
}

const guard = new AuthGuard();
export const AuthenticationGuard: (minTier: AuthenticationTier) => GuardFunction<"message"> = guard.Init.bind(guard);
