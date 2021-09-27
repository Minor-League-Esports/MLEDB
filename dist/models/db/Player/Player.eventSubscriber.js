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
exports.PlayerSubscriber = void 0;
const core_1 = require("@mikro-orm/core");
const Player_type_1 = require("./Player.type");
const PlayerHistory_type_1 = require("../PlayerHistory/PlayerHistory.type");
const Role_1 = require("../Enums/Role");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const graphql_1 = require("graphql");
const discord_1 = require("@typeit/discord");
let PlayerSubscriber = class PlayerSubscriber {
    getSubscribedEntities() {
        return [Player_type_1.Player];
    }
    async beforeUpdate(args) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q;
        const special_teams = await this.teamService.getMetaTeams();
        if (special_teams.some(t => t.name === args.entity.team.name)) {
            args.entity.role = Role_1.Role.NONE;
        }
        const deprecated_roles = [Role_1.Role.ReserveA, Role_1.Role.ReserveB, Role_1.Role.ReserveC];
        if (deprecated_roles.includes(args.entity.role)) {
            throw new graphql_1.GraphQLError("Reserve Roles have been deprecated and new reserves may not be signed.");
        }
        // moved this to beforeUpdate because for some reason, oldTeam was null in afterUpdate
        // it is not null here
        if (((_b = (_a = args === null || args === void 0 ? void 0 : args.changeSet) === null || _a === void 0 ? void 0 : _a.payload) === null || _b === void 0 ? void 0 : _b.team) && ((_d = (_c = args.changeSet) === null || _c === void 0 ? void 0 : _c.originalEntity) === null || _d === void 0 ? void 0 : _d.team) && ((_f = (_e = args.changeSet) === null || _e === void 0 ? void 0 : _e.originalEntity) === null || _f === void 0 ? void 0 : _f.team) !== ((_h = (_g = args === null || args === void 0 ? void 0 : args.changeSet) === null || _g === void 0 ? void 0 : _g.payload) === null || _h === void 0 ? void 0 : _h.team)) {
            // Unassign player from staff positions on their old team
            const oldTeamName = (_k = (_j = args.changeSet) === null || _j === void 0 ? void 0 : _j.originalEntity) === null || _k === void 0 ? void 0 : _k.team;
            const oldTeam = await this.teamService.getTeamByName(oldTeamName, ["branding"]);
            core_1.RequestContext.create(this.orm.em, async () => {
                await this.franchiseStaffService.removePlayerFromFranchiseStaff(args.entity, oldTeam);
            });
        }
        if ((_l = args.changeSet) === null || _l === void 0 ? void 0 : _l.payload.team) {
            const originalTeamName = await new Promise(resolve => {
                core_1.RequestContext.create(this.orm.em, async () => {
                    resolve((await this.playerService.getPlayerById(args.entity.id, ["team"])).team.name);
                });
            });
            const newTeam = (_m = args.entity) === null || _m === void 0 ? void 0 : _m.team;
            const newTeamName = (_o = newTeam === null || newTeam === void 0 ? void 0 : newTeam.name) !== null && _o !== void 0 ? _o : newTeam;
            // Team name is required for players, if it is undefined, we probably don't care?
            if (originalTeamName !== newTeamName) {
                await this.ls.log({ payloadTeam: (_p = args === null || args === void 0 ? void 0 : args.changeSet) === null || _p === void 0 ? void 0 : _p.payload.team, originalEntityTeam: (_q = args === null || args === void 0 ? void 0 : args.changeSet.originalEntity) === null || _q === void 0 ? void 0 : _q.team });
                if (await this.rosterLockService.isRosterLocked() && !special_teams.some(t => t.name === newTeamName)) {
                    throw new graphql_1.GraphQLError("Roster is currently locked so this operation cannot be performed");
                }
            }
        }
    }
    async afterUpdate(args) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y;
        const history = PlayerHistory_type_1.PlayerHistory.create(args.entity);
        const em = args.em.fork(false, false);
        em.nativeInsert(history);
        const playerDiscordId = (_b = (_a = args.changeSet) === null || _a === void 0 ? void 0 : _a.originalEntity) === null || _b === void 0 ? void 0 : _b.discordId;
        const oldTeamName = (_d = (_c = args.changeSet) === null || _c === void 0 ? void 0 : _c.originalEntity) === null || _d === void 0 ? void 0 : _d.team;
        if (((_f = (_e = args === null || args === void 0 ? void 0 : args.changeSet) === null || _e === void 0 ? void 0 : _e.payload) === null || _f === void 0 ? void 0 : _f.team) && ((_h = (_g = args.changeSet) === null || _g === void 0 ? void 0 : _g.originalEntity) === null || _h === void 0 ? void 0 : _h.team) && ((_k = (_j = args.changeSet) === null || _j === void 0 ? void 0 : _j.originalEntity) === null || _k === void 0 ? void 0 : _k.team) !== ((_m = (_l = args === null || args === void 0 ? void 0 : args.changeSet) === null || _l === void 0 ? void 0 : _l.payload) === null || _m === void 0 ? void 0 : _m.team)) {
            // Team has changed
            const newTeamName = args.changeSet.payload.team;
            const newTeam = await this.teamService.getTeamByName(newTeamName, ["branding"]);
            // Unassign player from staff positions on their old team
            const oldTeam = await this.teamService.getTeamByName(oldTeamName, ["branding"]);
            await this.transactionUpdateService.updatePlayerName(args.entity, newTeam);
            await this.transactionUpdateService.updatePlayerRoles(args.entity, newTeam, oldTeam);
            const message = await this.transactionNotificationService.getTransactionVerbiage(args.entity, oldTeam, newTeam);
            await this.transactionNotificationService.sendTransactionNotification(message);
        }
        if (((_p = (_o = args === null || args === void 0 ? void 0 : args.changeSet) === null || _o === void 0 ? void 0 : _o.payload) === null || _p === void 0 ? void 0 : _p.league) && ((_r = (_q = args === null || args === void 0 ? void 0 : args.changeSet) === null || _q === void 0 ? void 0 : _q.originalEntity) === null || _r === void 0 ? void 0 : _r.league) && ((_t = (_s = args === null || args === void 0 ? void 0 : args.changeSet) === null || _s === void 0 ? void 0 : _s.payload) === null || _t === void 0 ? void 0 : _t.league) !== ((_v = (_u = args === null || args === void 0 ? void 0 : args.changeSet) === null || _u === void 0 ? void 0 : _u.originalEntity) === null || _v === void 0 ? void 0 : _v.league)) {
            const oldLeague = (_x = (_w = args.changeSet) === null || _w === void 0 ? void 0 : _w.originalEntity) === null || _x === void 0 ? void 0 : _x.league;
            const oldLeagueEmoji = await this.brandingService.toLeagueEmoji(oldLeague);
            const oldTeamEmoji = await this.brandingService.getEmoji(oldTeamName);
            // League has changed
            const newLeague = (_y = args.changeSet) === null || _y === void 0 ? void 0 : _y.entity.league;
            const newLeagueEmoji = await this.brandingService.toLeagueEmoji(newLeague);
            await this.transactionNotificationService.sendTransactionNotification(`${oldLeagueEmoji}${newLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has moved from ${oldLeagueEmoji} to ${newLeagueEmoji}`);
            const mainServer = await this.dhs.getMainServer();
            const member = mainServer.member(args.entity.discordId);
            if (!member) {
                await this.ls.warn(`Player ${args.entity.name} not found in server ${mainServer.name}!`, "Error updating player league roles!");
            }
            else {
                // Remove old league
                const oldLeagueRoleName = `${await this.brandingService.toProperCase(oldLeague)} League`;
                const oldLeagueRole = mainServer.roles.cache.find((r) => r.name === oldLeagueRoleName);
                if (!oldLeagueRole) {
                    await this.ls.warn(`Role ${oldLeagueRoleName} not found in server ${mainServer.name}!`, "Error updating player league roles!");
                }
                else {
                    if (member.roles.cache.has(oldLeagueRole.id)) {
                        await member.roles.remove(oldLeagueRole);
                    }
                }
                // Add new league
                const newLeagueRoleName = `${await this.brandingService.toProperCase(newLeague)} League`;
                const newLeagueRole = mainServer.roles.cache.find((r) => r.name === newLeagueRoleName);
                if (!newLeagueRole) {
                    await this.ls.warn(`Role ${newLeagueRoleName} not found in server ${mainServer.name}!`, "Error updating player league roles!");
                }
                else {
                    await member.roles.add(newLeagueRole);
                }
            }
        }
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.RosterLockService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "rosterLockService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionNotificationService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "transactionNotificationService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionUpdateService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "transactionUpdateService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "teamService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], PlayerSubscriber.prototype, "client", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FranchiseStaffService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "franchiseStaffService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], PlayerSubscriber.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], PlayerSubscriber.prototype, "playerService", void 0);
PlayerSubscriber = __decorate([
    (0, core_1.Subscriber)()
], PlayerSubscriber);
exports.PlayerSubscriber = PlayerSubscriber;
