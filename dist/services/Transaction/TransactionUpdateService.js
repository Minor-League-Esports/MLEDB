"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionUpdateService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
let TransactionUpdateService = class TransactionUpdateService {
    async getDiscordTeamRoles(member, team) {
        let roleName;
        if (team.name === "FA") {
            roleName = "Free Agent";
        }
        else if (team.name === "RFA") {
            roleName = "Restricted FA";
        }
        else if (team.name === "WW") {
            roleName = "Waivers";
        }
        else if (team.name === "Pend") {
            roleName = "Pending FA";
        }
        else {
            roleName = team.name;
        }
        return member.guild.roles.cache.filter(e => e.name.toLowerCase() === roleName.toLowerCase()).map(e => e);
    }
    async updatePlayerName(player, newTeam) {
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
            }
            else if (newTeam.callsign == "") {
                await member.setNickname(`${player.name}`, "Automated transaction update");
            }
            else {
                await member.setNickname(`${player.name}`, "Automated transaction update");
                await this.ls.warn("Missing Callsign Error", `Cannot set player name for new ${newTeam.name} player ${player}`);
            }
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await this.ls.reportException(e, `Failed to update member nickname: ${player.name} name possibly out of sync`);
        }
        return player;
    }
    async updatePlayerRoles(player, newTeam, oldTeam) {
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
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `Failed to remove member roles: ${player.name} roles possibly out of sync\nRoles: ${oldRoles.map(e => e.name).join(", ")}`);
            }
        }
        else {
            await this.ls.warn("Missing Team Role Error", `Cannot find ${oldTeam.name} role on ${server.name}`);
        }
        if (newRoles.length) {
            try {
                await member.roles.add(newRoles);
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `Failed to add member roles: ${player.name} roles possibly out of sync\nRoles: ${newRoles.map(e => e.name).join(", ")}`);
            }
        }
        else {
            await this.ls.warn("Missing Team Role Error", `Cannot find ${newTeam.name} role on ${server.name}`);
        }
        return player;
    }
    async updatePlayerFranchiseRoles(player, team, franchiseStaff) {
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
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `Failed to remove member roles: ${player.name} roles possibly out of sync`);
            }
        }
        else {
            try {
                await member.roles.add(role);
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `Failed to add member roles: ${player.name} roles possibly out of sync`);
            }
        }
        return player;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], TransactionUpdateService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], TransactionUpdateService.prototype, "dhs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], TransactionUpdateService.prototype, "bs", void 0);
TransactionUpdateService = __decorate([
    (0, inversify_1.injectable)()
], TransactionUpdateService);
exports.TransactionUpdateService = TransactionUpdateService;
