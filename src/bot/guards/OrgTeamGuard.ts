import {OrgTeam} from "../../models/db/Enums/OrgTeam";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {ILogService} from "../../services/Log/LogService";
import { GuardFunction } from "@typeit/discord";
import {IPlayerService} from "../../services/Player/PlayerService";
import {IAuthenticationService} from "../../services/Authentication/AuthenticationService";

class _OrgTeamGuard {
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;

    Init(orgTeams: OrgTeam[], admin = false): GuardFunction<"message"> {
        return async (
            [message],
            client,
            next
        ) => {
            try {
                const player = await this.ps.getPlayerByDiscordId(message.author.id);
                const teams = await this.ps.getOrgTeams(player);
                const teamAdmins = await this.ps.getPlayerOrgTeamAdmins(player);
                if (teams.some(t => orgTeams.includes(t))) {
                    if (admin && teamAdmins.some(t => orgTeams.includes(t))){
                        await next();
                    }
                    else{
                        await next();
                    }
                } else {
                    // Admin override
                    const authorAuthTier = await this.authService.getPermissionLevelByDiscordId(message.author.id);
                    if(authorAuthTier === 0) {
                        await next();
                    }
                }
            } catch (e) {
                await this.ls.warn(e);
            }
        };
    }
}

const guard = new _OrgTeamGuard();
export const OrgTeamGuard: (orgTeams: OrgTeam[], admin: boolean) => GuardFunction<"message"> = guard.Init.bind(guard);