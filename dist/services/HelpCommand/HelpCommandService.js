"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HelpCommandService = void 0;
const inversify_1 = require("inversify");
const discord_1 = require("@typeit/discord");
const AuthenticationTier_1 = require("../../models/db/Enums/AuthenticationTier");
const HelpCommandInfo_1 = require("../../models/internal/HelpCommandInfo/HelpCommandInfo");
let HelpCommandService = class HelpCommandService {
    constructor() {
        this.authTierFilter = (authTier) => (c) => authTier <= c.authTier;
        this.orgTeamFilter = (orgTeams) => (c) => Boolean(c.orgTeams.length) && orgTeams.some(ot => c.orgTeams.includes(ot));
    }
    _transformCommandInfos(command) {
        var _a, _b, _c, _d;
        const helpCommandInfo = new HelpCommandInfo_1.HelpCommandInfo();
        helpCommandInfo.prefix = command.prefix.toString();
        helpCommandInfo.authTier = ((_a = command.infos) === null || _a === void 0 ? void 0 : _a.authTier) || AuthenticationTier_1.AuthenticationTier.ADMIN;
        helpCommandInfo.description = ((_b = command.infos.description) === null || _b === void 0 ? void 0 : _b.toString()) || "Ping Riz to add a description here";
        const [commandName, ...args] = command.commandName.toString().split(" :");
        helpCommandInfo.orgTeams = ((_c = command.infos) === null || _c === void 0 ? void 0 : _c.orgTeams) || [];
        helpCommandInfo.command = commandName;
        helpCommandInfo.arguments = args;
        helpCommandInfo.documentation = (_d = command.infos) === null || _d === void 0 ? void 0 : _d.documentation;
        return helpCommandInfo;
    }
    async getAllCommands() {
        return discord_1.Client.getCommands().map(this._transformCommandInfos);
    }
    async getFilteredCommandByAuthTier(authTier) {
        return (await this.getAllCommands()).filter(this.authTierFilter(authTier));
    }
    async getFilteredCommandByOrgTeams(orgTeams) {
        return (await this.getAllCommands()).filter(this.orgTeamFilter(orgTeams));
    }
    async getFilteredCommandByAuthTierAndOrgTeams(authTier, orgTeams) {
        const allCommands = await this.getAllCommands();
        const authTierFilter = this.authTierFilter(authTier);
        const orgTeamFilter = this.orgTeamFilter(orgTeams);
        return allCommands.filter(c => authTierFilter(c) || orgTeamFilter(c));
    }
};
HelpCommandService = __decorate([
    (0, inversify_1.injectable)()
], HelpCommandService);
exports.HelpCommandService = HelpCommandService;
