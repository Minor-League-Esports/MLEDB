import {inject, injectable} from "inversify";
import {AuthenticationTier} from "../../models/Enums/AuthenticationTier";
import {User} from "discord.js";
import {IPlayerService} from "../Player/PlayerService";
import {TYPES} from "../types";
import {Player} from "../../models/Player/Player.type";
import {OrgTeam} from "../../models/Enums/OrgTeam";


export interface IAuthenticationService {
    getPermissionLevelForDiscordUser(user: User): Promise<AuthenticationTier>
}

@injectable()
export class AuthenticationService implements IAuthenticationService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    async getPermissionLevelForDiscordUser(user: User): Promise<AuthenticationTier> {
        const player: Player = await this.playerService.getPlayerByDiscordId(user.id);
        const orgTeams: Array<OrgTeam> = player.orgTeams.getItems().map(pto => pto.orgTeam);
        if(orgTeams.includes(OrgTeam.MLEDB_ADMIN)) {
            return AuthenticationTier.ADMIN;
        }
        else if(orgTeams.includes(OrgTeam.COUNCIL)) {
            return AuthenticationTier.COUNCIL;
        }
        else if(orgTeams.includes(OrgTeam.LEAGUE_OPERATIONS)) {
            return AuthenticationTier.LO;
        }
        // Compare ids to prevent reference errors
        if(player.team.assistantGeneralManager.id === player.id || player.team.generalManager.id === player.id) {
            return AuthenticationTier.FRANCHISE_LEADERSHIP;
        }

        return AuthenticationTier.COMMUNITY_MEMBER;
    }

}