"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BetaBot = void 0;
const discord_1 = require("@typeit/discord");
const Path = __importStar(require("path"));
const constants_1 = require("../constants");
const BaseBot_1 = require("./BaseBot");
const inversify_config_1 = require("../services/inversify.config");
const types_1 = require("../services/types");
const core_1 = require("@mikro-orm/core");
let BetaBot = class BetaBot extends BaseBot_1.BaseBot {
    constructor() {
        super();
    }
    async onReady() {
        var _a, _b;
        await this.ls.log("Running onReady...", `Logged in as ${(_a = this.client.user) === null || _a === void 0 ? void 0 : _a.tag}!`);
        (_b = this.client.user) === null || _b === void 0 ? void 0 : _b.setActivity(this.status);
        const schemaGenerator = this.orm.getSchemaGenerator();
        await this.ls.log(`<@!112140878637707264>${await schemaGenerator.getUpdateSchemaSQL(false, true)}`, "SQL Update Script");
        await this.scrimStateService.onReady();
    }
    async PrepareToGiveBetaRole() {
        const betaServer = this.client.guilds.resolve("808031593339420682");
        const helpChannel = betaServer.channels.resolve("808102275515547670");
        const helpMessage = (await helpChannel.messages.fetch({ limit: 1 })).array()[0];
        const testerRole = betaServer.roles.cache.find(r => r.name === "Beta Tester");
        await helpMessage.react("✅");
        const filterFunction = (messageReaction) => messageReaction.emoji.name === "✅";
        const collector = helpMessage.createReactionCollector(filterFunction);
        collector.on("collect", async (reaction, user) => {
            const member = await betaServer.members.fetch(user);
            await member.roles.add(testerRole);
            await reaction.users.remove(user);
        });
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], BetaBot.prototype, "client", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], BetaBot.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], BetaBot.prototype, "scrimStateService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], BetaBot.prototype, "orm", void 0);
__decorate([
    (0, discord_1.On)("ready"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BetaBot.prototype, "onReady", null);
__decorate([
    (0, discord_1.Once)("ready"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BetaBot.prototype, "PrepareToGiveBetaRole", null);
BetaBot = __decorate([
    (0, discord_1.Discord)("!", {
        import: [
            Path.join(__dirname, "commands", "Management", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Administration", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Informational", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Replays", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Scrim", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Fun", `*.command${constants_1.fileExtension}`)
        ]
    }),
    __metadata("design:paramtypes", [])
], BetaBot);
exports.BetaBot = BetaBot;
