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
exports.PlayerService = void 0;
const core_1 = require("@mikro-orm/core");
const Player_type_1 = require("../../models/db/Player/Player.type");
const inversify_1 = require("inversify");
const types_1 = require("../types");
const Platform_1 = require("../../models/db/Enums/Platform");
const PlayerToOrg_type_1 = require("../../models/db/PlayerToOrg/PlayerToOrg.type");
const discord_js_1 = require("discord.js");
const League_1 = require("../../models/db/Enums/League");
const PlayerHistory_type_1 = require("../../models/db/PlayerHistory/PlayerHistory.type");
let PlayerService = class PlayerService {
    async getPlayerById(id, populate = false) {
        return this.orm.em.findOneOrFail(Player_type_1.Player, { id }, { populate });
    }
    async getPlayers(q, populate = false) {
        return this.orm.em.find(Player_type_1.Player, q, { populate });
    }
    async createPlayer(data) {
        const player = new Player_type_1.Player(data);
        await this.orm.em.persistAndFlush([player]);
        return player;
    }
    async updatePlayer(data, id) {
        let player = await this.orm.em.findOneOrFail(Player_type_1.Player, { id });
        player = Object.assign(player, data);
        await this.orm.em.persistAndFlush([player]);
        return player;
    }
    async getPlayerByMLEID(mleid, populate = false) {
        return await this.orm.em.findOneOrFail(Player_type_1.Player, { mleid }, { populate });
    }
    async getPlayerByDiscordId(discordId, populate = false) {
        return await this.orm.em.findOneOrFail(Player_type_1.Player, { discordId }, { populate });
    }
    async getPlayerByName(name, populate = false) {
        return await this.orm.em.findOneOrFail(Player_type_1.Player, { name }, { populate });
    }
    async getAllPlayers() {
        return await this.orm.em.find(Player_type_1.Player, {}, { populate: true });
    }
    async getPreferredPlatform(data) {
        if (data.preferredPlatform === null) {
            if (data.hasOwnProperty("accounts")) {
                const accounts = data.accounts.getItems();
                if (accounts.length) {
                    return accounts[0].platform;
                }
            }
            return Platform_1.Platform.UNKNOWN;
        }
        else {
            return data.preferredPlatform;
        }
    }
    async getOrgTeams(player) {
        if (player.orgTeams.isInitialized(true)) {
            return player.orgTeams.getItems().map(otp => otp.orgTeam);
        }
        else {
            return (await player.orgTeams.loadItems()).map(otp => otp.orgTeam);
        }
    }
    async getPlayersByOrgTeam(orgTeam) {
        const playerToOrgs = await this.orm.em.find(PlayerToOrg_type_1.PlayerToOrg, { orgTeam }, { populate: ["player"] });
        return playerToOrgs.map(pto => pto.player);
    }
    async getPlayerAccountsByPlatform(player, platform) {
        if (platform) {
            return player.accounts.getItems().filter(p => p.platform.toLowerCase() === platform.toLowerCase());
        }
        else {
            return player.accounts.getItems();
        }
    }
    async isPcPlayer(player) {
        if (!player.accounts.isInitialized()) {
            await player.accounts.init();
        }
        return Boolean(player.accounts.getItems().find(a => a.platform === Platform_1.Platform.STEAM || a.platform === Platform_1.Platform.EPIC));
    }
    async resolvePlayer(data, populate = false) {
        // Players are Players
        if (data instanceof Player_type_1.Player) {
            return data;
        }
        if (data instanceof discord_js_1.GuildMember || data instanceof discord_js_1.User) {
            try {
                return await this.getPlayerByDiscordId(data.id);
            }
            catch (_a) {
                // don't care about this error
            }
        }
        // Name, tracker link? 
        if (isNaN(Number(data)) && typeof data === "string") {
            try {
                return await this.getPlayerByName(data, populate);
            }
            catch (_b) {
                // don't care about this error
            }
        }
        // MLEID, Discord ID? 
        if (!isNaN(Number(data))) {
            try {
                return await this.getPlayerByMLEID(data);
            }
            catch (_c) {
                // don't care about this error
            }
            try {
                return await this.getPlayerByDiscordId(data);
            }
            catch (_d) {
                // don't care about this error
            }
        }
    }
    async getSuspensionsForPlayerInInterval(p, begin, end = new Date()) {
        const player = await this.resolvePlayer(p);
        if (!player)
            throw new Error("Could not identify player!");
        const query = `
WITH PLAYER_HISTORIES AS (SELECT row_number() OVER (ORDER BY timestamp) AS i, timestamp, suspended, mleid
                          from PLAYER_HISTORY
                          WHERE MLEID = ${player.mleid} AND created_at BETWEEN '${begin.toISOString()}' AND '${end.toISOString()}'
                          ORDER BY timestamp
    )
SELECT beginSuspension.timestamp AS "From",
       beginSuspension.i         AS "FromIndex",
       COALESCE(endSuspension.timestamp, CURRENT_TIMESTAMP)   AS "To",
       endSuspension.i           AS "ToIndex"

FROM PLAYER_HISTORIES preSuspension
         INNER JOIN PLAYER_HISTORIES beginSuspension ON beginSuspension.i = preSuspension.i + 1
         LEFT JOIN PLAYER_HISTORIES endSuspension
                   ON endSuspension.i > beginSuspension.i
                       AND endSuspension.suspended = false
                       AND endSuspension.i = (SELECT MIN(i)
                                              FROM PLAYER_HISTORIES iPH
                                              WHERE iPH.i > beginSuspension.i AND iPH.suspended = false)

WHERE preSuspension.suspended = false
  AND beginSuspension.suspended = true;
`;
        const result = await this.orm.em.execute(query);
        return result.reduce((c, v) => [...c, {
                from: v["from"],
                to: v["to"]
            }], []);
    }
    async wasPlayerPremierLeagueInInterval(p, begin, end) {
        const player = await this.resolvePlayer(p);
        if (!player)
            throw new Error("Could not resolve player!");
        if (!end) {
            if (player.league === League_1.League.PREMIER)
                return true;
            end = new Date();
        }
        const histories = await this.orm.em.find(PlayerHistory_type_1.PlayerHistory, {
            timestamp: {
                $gte: begin,
                $lte: end
            }
        });
        return histories.some(h => h.league === League_1.League.PREMIER);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], PlayerService.prototype, "orm", void 0);
PlayerService = __decorate([
    (0, inversify_1.injectable)()
], PlayerService);
exports.PlayerService = PlayerService;
