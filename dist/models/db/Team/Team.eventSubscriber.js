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
exports.TeamSubscriber = void 0;
const core_1 = require("@mikro-orm/core");
const Team_type_1 = require("./Team.type");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const FranchiseStaff_1 = require("../Enums/FranchiseStaff");
let TeamSubscriber = class TeamSubscriber {
    getSubscribedEntities() {
        return [Team_type_1.Team];
    }
    async beforeUpdate(args) {
        // Store the existing team first, do this in a request context to ensure we get a *fresh* copy from the database, unmodified, with the items that we need populated
        // Wrap in a promise to prevent racing
        await new Promise(resolve => {
            core_1.RequestContext.create(this.orm.em, async () => {
                await this.contextService.set(`PreUpdateTeam:${args.entity.name}`, await this.teamService.getTeamByName(args.entity.name, ["franchiseManager", "generalManager", "doublesAssistantGeneralManager", "standardAssistantGeneralManager", "prSupport"]));
                resolve();
            });
        });
    }
    async afterUpdate(args) {
        const teamEmoji = await this.brandingService.getEmoji(args.entity.name);
        if (!args.changeSet || !args.changeSet.payload) {
            // We know that there are no changes here, so we don't need to care
            await this.ls.log("No changeset or payload found, skipping afterUpdate.");
            return;
        }
        const originalTeam = await this.contextService.get(`PreUpdateTeam:${args.entity.name}`);
        const newTeam = args.entity;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const staffCheck = async (property, name) => {
            var _a, _b, _c, _d, _e, _f, _g, _h;
            try {
                const oldStaffId = (_b = (_a = originalTeam === null || originalTeam === void 0 ? void 0 : originalTeam[property]) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : originalTeam === null || originalTeam === void 0 ? void 0 : originalTeam[property];
                const newStaffId = (_d = (_c = newTeam === null || newTeam === void 0 ? void 0 : newTeam[property]) === null || _c === void 0 ? void 0 : _c.id) !== null && _d !== void 0 ? _d : newTeam === null || newTeam === void 0 ? void 0 : newTeam[property];
                const staff = (0, FranchiseStaff_1.stringToPosition)(name);
                if (oldStaffId !== newStaffId) {
                    let newStaff, oldStaff;
                    if ((newTeam === null || newTeam === void 0 ? void 0 : newTeam[property]) instanceof String) {
                        newStaff = newTeam === null || newTeam === void 0 ? void 0 : newTeam[property];
                    }
                    else if ((_e = newTeam === null || newTeam === void 0 ? void 0 : newTeam[property]) === null || _e === void 0 ? void 0 : _e.name) {
                        newStaff = (_f = newTeam === null || newTeam === void 0 ? void 0 : newTeam[property]) === null || _f === void 0 ? void 0 : _f.name;
                    }
                    else {
                        newStaff = false;
                    }
                    if ((originalTeam === null || originalTeam === void 0 ? void 0 : originalTeam[property]) instanceof String) {
                        oldStaff = originalTeam === null || originalTeam === void 0 ? void 0 : originalTeam[property];
                    }
                    else if ((_g = originalTeam === null || originalTeam === void 0 ? void 0 : originalTeam[property]) === null || _g === void 0 ? void 0 : _g.name) {
                        oldStaff = (_h = originalTeam === null || originalTeam === void 0 ? void 0 : originalTeam[property]) === null || _h === void 0 ? void 0 : _h.name;
                    }
                    else {
                        oldStaff = false;
                    }
                    await this.ls.log(JSON.stringify({
                        newStaff, newStaffId,
                        oldStaff, oldStaffId,
                        scrimState: await this.contextService.get("scrim-state")
                    }), "Team Staff Diff (Soviet also needs this)", undefined);
                    // If there is a change
                    if (oldStaff) {
                        // staff position unoccupied -> somebody stepped down
                        const oldFm = await this.playerService.getPlayerById(oldStaffId);
                        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${oldFm.discordId}> has stepped down as ${args.entity.name} ${name}`);
                        await this.transactionUpdateService.updatePlayerFranchiseRoles(oldFm, originalTeam, staff);
                    }
                    if (newStaff) {
                        // new staff position filled
                        const newFm = await this.playerService.getPlayerById(newStaffId);
                        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${newFm.discordId}> is now ${name} for the ${args.entity.name}`);
                        await this.transactionUpdateService.updatePlayerFranchiseRoles(newFm, originalTeam, staff);
                    }
                }
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Soviet needs to see this");
            }
        };
        if (args.changeSet.payload.hasOwnProperty("franchiseManager")) {
            await staffCheck("franchiseManager", "Franchise Manager");
        }
        if (args.changeSet.payload.hasOwnProperty("generalManager")) {
            await staffCheck("generalManager", "General Manager");
        }
        if (args.changeSet.payload.hasOwnProperty("doublesAssistantGeneralManager")) {
            await staffCheck("doublesAssistantGeneralManager", "Assistant General Manager");
        }
        if (args.changeSet.payload.hasOwnProperty("standardAssistantGeneralManager")) {
            await staffCheck("standardAssistantGeneralManager", "Assistant General Manager");
        }
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], TeamSubscriber.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionNotificationService),
    __metadata("design:type", Object)
], TeamSubscriber.prototype, "transactionNotificationService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionUpdateService),
    __metadata("design:type", Object)
], TeamSubscriber.prototype, "transactionUpdateService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], TeamSubscriber.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], TeamSubscriber.prototype, "contextService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], TeamSubscriber.prototype, "teamService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], TeamSubscriber.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], TeamSubscriber.prototype, "ls", void 0);
TeamSubscriber = __decorate([
    (0, core_1.Subscriber)()
], TeamSubscriber);
exports.TeamSubscriber = TeamSubscriber;
