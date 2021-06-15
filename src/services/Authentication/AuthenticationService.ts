import { inject, injectable } from "inversify";
import { AuthenticationTier } from "../../models/db/Enums/AuthenticationTier";
import { User } from "discord.js";
import { IPlayerService } from "../Player/PlayerService";
import { TYPES } from "../types";
import { Player } from "../../models/db/Player/Player.type";
import { OrgTeam } from "../../models/db/Enums/OrgTeam";
import { ITeamService } from "../Team/TeamService";
import { Client } from "@typeit/discord";
import { MikroORM } from "@mikro-orm/core";

export interface IAuthenticationService {
    getPermissionLevelByDiscordId(id: string): Promise<AuthenticationTier>;

    getPermissionLevelForDiscordUser(user: User): Promise<AuthenticationTier>;

    getPermissionLevelByPlayer(player: Player): Promise<AuthenticationTier>;

    getPermissionLevelByMLEID(mleid: number): Promise<AuthenticationTier>;
}

@injectable()
export class AuthenticationService implements IAuthenticationService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.TeamService) teamService: ITeamService;
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.DiscordClient) client: Client;

    async getPermissionLevelByDiscordId(id: string): Promise<AuthenticationTier> {
        const player: Player = await this.playerService.getPlayerByDiscordId(id, ["team"]);
        return this.getPermissionLevelByPlayer(player);
    }
    async getPermissionLevelByPlayer(player: Player): Promise<AuthenticationTier> {
        const orgTeams: OrgTeam[] = await this.playerService.getOrgTeams(player);
        if (orgTeams.includes(OrgTeam.MLEDB_ADMIN)) {
            return AuthenticationTier.ADMIN;
        } else if (orgTeams.includes(OrgTeam.COUNCIL)) {
            return AuthenticationTier.COUNCIL;
        } else if (orgTeams.includes(OrgTeam.LEAGUE_OPERATIONS)) {
            return AuthenticationTier.LO;
        }
        if (player.team.franchiseManager?.id === player.id) {
            return AuthenticationTier.FRANCHISE_MANAGER;
        }
        // Compare ids to prevent reference errors
        if (
            player.team.doublesAssistantGeneralManager?.id === player.id ||
            player.team.generalManager?.id === player.id ||
            player.team.standardAssistantGeneralManager?.id === player.id
        ) {
            return AuthenticationTier.FRANCHISE_STAFF;
        }

        const teamCaptains: Player[] = await this.teamService.getCaptains(player.team);
        // Compare ids to prevent reference errors
        if (teamCaptains.map(c => c.id).includes(player.id)) {
            return AuthenticationTier.CAPTAIN;
        }

        if (player.team.name !== "Community") {
            return AuthenticationTier.PLAYER;
        }

        return AuthenticationTier.COMMUNITY_MEMBER;
    }
    async getPermissionLevelByMLEID(mleid: number): Promise<AuthenticationTier> {
        const player: Player = await this.playerService.getPlayerByMLEID(mleid, false);
        return this.getPermissionLevelByPlayer(player);
    }

    async getPermissionLevelForDiscordUser(user: User): Promise<AuthenticationTier> {
        // Note that the order of this function is *very* important
        // Things that are checked first take priority over things that are checked later.
        const player: Player = await this.playerService.getPlayerByDiscordId(user.id, false);
        return this.getPermissionLevelByPlayer(player);
    }
}
