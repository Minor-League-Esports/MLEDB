import { inject, injectable } from "inversify";
import { TYPES } from "../types";
import { Team } from "../../models/db/Team/Team.type";
import { Player } from "../../models/db/Player/Player.type";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { ILogService } from "../Log/LogService";
import { GuildMember, Role } from "discord.js";
import { FranchiseStaff } from "../../models/db/Enums/FranchiseStaff";
import { IBrandingService } from "../Branding/BrandingService";

/**
 * This service is responsible for updating a player's name, roles, etc.
 */
export interface ITransactionUpdateService {
    getDiscordTeamRoles(member: GuildMember, team: Team): Promise<Array<Role>>;

    updatePlayerName(player: Player, newTeam: Team): Promise<Player>;

    updatePlayerRoles(player: Player, newTeam: Team, oldTeam: Team): Promise<Player>;

    updatePlayerFranchiseRoles(player: Player, team: Team, franchiseStaff: FranchiseStaff): Promise<Player>;
}

@injectable()
export class TransactionUpdateService implements ITransactionUpdateService {
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.BrandingService) bs: IBrandingService;

    async getDiscordTeamRoles(member: GuildMember, team: Team): Promise<Array<Role>> {
        let roleName: string;
        if (team.name === "FA") {
            roleName = "Free Agent";
        } else if (team.name === "RFA") {
            roleName = "Restricted FA";
        } else if (team.name === "WW") {
            roleName = "Waivers";
        } else if (team.name === "Pend") {
            roleName = "Pending FA";
        } else {
            roleName = team.name;
        }

        return member.guild.roles.cache.filter(e => e.name.toLowerCase() === roleName.toLowerCase()).map(e => e);
    }

    async updatePlayerName(player: Player, newTeam: Team): Promise<Player> {
        // TODO: This should subscribe to a list of servers who want syncing or something
        const server = await this.dhs.getMainServer();
        if (!server) {
            await this.ls.warn("Missing Main Server Error", "Cannot find main server from DiscordHelperService");
        }

        const member = await server.members.fetch(player.discordId);
        if (!member) {
            return player;
        }

        try {
            if (newTeam.callsign) {
                await member.setNickname(`${newTeam.callsign} | ${player.name}`, "Automated transaction update");
            } else if (newTeam.callsign == "") {
                await member.setNickname(`${player.name}`, "Automated transaction update");
            } else {
                await member.setNickname(`${player.name}`, "Automated transaction update");
                await this.ls.warn(
                    "Missing Callsign Error",
                    `Cannot set player name for new ${newTeam.name} player ${player}`
                );
            }
        } catch (e) {
            await this.ls.reportException(
                e,
                `Failed to update member nickname: ${player.name} name possibly out of sync`
            );
        }

        return player;
    }

    async updatePlayerRoles(player: Player, newTeam: Team, oldTeam: Team): Promise<Player> {
        // TODO: This should subscribe to a list of servers who want syncing or something
        const server = await this.dhs.getMainServer();
        if (!server) {
            await this.ls.warn("Missing Main Server Error", "Cannot find main server from DiscordHelperService");
        }

        const member = await server.members.fetch(player.discordId);
        if (!member) {
            return player;
        }

        const oldRoles = await this.getDiscordTeamRoles(member, oldTeam);
        const newRoles = await this.getDiscordTeamRoles(member, newTeam);

        if (oldRoles.length) {
            try {
                await member.roles.remove(oldRoles);
            } catch (e) {
                await this.ls.reportException(
                    e,
                    `Failed to remove member roles: ${player.name} roles possibly out of sync\nRoles: ${oldRoles
                        .map(e => e.name)
                        .join(", ")}`
                );
            }
        } else {
            await this.ls.warn("Missing Team Role Error", `Cannot find ${oldTeam.name} role on ${server.name}`);
        }

        if (newRoles.length) {
            try {
                await member.roles.add(newRoles);
            } catch (e) {
                await this.ls.reportException(
                    e,
                    `Failed to add member roles: ${player.name} roles possibly out of sync\nRoles: ${newRoles
                        .map(e => e.name)
                        .join(", ")}`
                );
            }
        } else {
            await this.ls.warn("Missing Team Role Error", `Cannot find ${newTeam.name} role on ${server.name}`);
        }

        return player;
    }

    async updatePlayerFranchiseRoles(player: Player, team: Team, franchiseStaff: FranchiseStaff): Promise<Player> {
        const server = await this.dhs.getMainServer();
        const role = await this.dhs.getFranchiseStaffRole(franchiseStaff);
        if (!server) {
            await this.ls.warn("Missing Main Server Error", "Cannot find main server from DiscordHelperService");
        }

        const member = await server.members.fetch(player.discordId);
        if (!member) {
            return player;
        }

        if (member.roles.cache.has(role.id)) {
            try {
                await member.roles.remove(role);
            } catch (e) {
                await this.ls.reportException(
                    e,
                    `Failed to remove member roles: ${player.name} roles possibly out of sync`
                );
            }
        } else {
            try {
                await member.roles.add(role);
            } catch (e) {
                await this.ls.reportException(
                    e,
                    `Failed to add member roles: ${player.name} roles possibly out of sync`
                );
            }
        }

        return player;
    }
}
