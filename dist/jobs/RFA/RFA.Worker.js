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
exports.RFAWorker = void 0;
const helpers_1 = require("../helpers");
const helpers_2 = require("../helpers");
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const discord_1 = require("@typeit/discord");
const Role_1 = require("../../models/db/Enums/Role");
class RFAWorker extends helpers_1.BaseWorker {
    constructor() {
        super();
        this.handler = async (job) => {
            const player = await this.playerService.getPlayerByMLEID(job.data.mleid, ["team"]);
            const isFranchiseStaff = await this.franchiseStaffService.isFranchiseStaff(player);
            if (player.suspended) {
                if (!isFranchiseStaff) {
                    await this.playerService.updatePlayer({ team: "FA", suspended: false, role: Role_1.Role.NONE }, player.id);
                    await this.logService.log(`<@${player.discordId}> (${player.name}) is no longer an RFA!`, "RFA Expiration");
                }
                else {
                    const server = await this.dhs.getMainServer();
                    const serverRoles = server.roles.cache;
                    if (!serverRoles)
                        throw new Error(`No roles found in server with id=${server.id}`);
                    const role = serverRoles.find(role => role.name.toLowerCase() === "restricted fa");
                    if (!role)
                        throw new Error(`Couldn't find Restricted FA role in server with id=${server.id}`);
                    await this.playerService.updatePlayer({ suspended: false, role: Role_1.Role.NONE }, player.id);
                    await this.logService.log(`<@${player.discordId}> (${player.name}) is no longer suspended!`, "Suspended Expiration");
                    const member = await server.members.fetch(player.discordId);
                    member.roles.remove(role);
                }
            }
        };
    }
    jobType() {
        return helpers_2.Jobs.RFA;
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], RFAWorker.prototype, "channelMapService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], RFAWorker.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], RFAWorker.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FranchiseStaffService),
    __metadata("design:type", Object)
], RFAWorker.prototype, "franchiseStaffService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], RFAWorker.prototype, "logService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], RFAWorker.prototype, "dhs", void 0);
const _RFAWorker = new RFAWorker();
exports.RFAWorker = _RFAWorker;
