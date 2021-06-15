import { AuthChecker } from "type-graphql";
import { AuthenticationTier } from "../../db/Enums/AuthenticationTier";
import { lazyInject } from "../../../services/inversify.config";
import { IAuthenticationService } from "../../../services/Authentication/AuthenticationService";
import { TYPES } from "../../../services/types";

class _AuthChecker {
    @lazyInject(TYPES.AuthenticationService)
    authService: IAuthenticationService;
    check: AuthChecker<any, AuthenticationTier> = async ({ context }, roles) => {
        if (!context.user?.discordId) return false;

        const user_tier = await this.authService.getPermissionLevelByDiscordId(context.user.discordId);
        if (roles.length === 0) {
            roles = [AuthenticationTier.COMMUNITY_MEMBER];
        }

        const min_tier = roles.reduce((p, c) => {
            if (c < p) {
                return c;
            }
            return p;
        }, AuthenticationTier.COMMUNITY_MEMBER);
        return user_tier <= min_tier;
    };
}

const x = new _AuthChecker();
const _cac = x.check.bind(x);
export { _cac as CustomAuthChecker };
