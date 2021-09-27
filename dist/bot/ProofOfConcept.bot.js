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
exports.ProofOfConceptBot = void 0;
const discord_1 = require("@typeit/discord");
const Path = __importStar(require("path"));
const constants_1 = require("../constants");
const BaseBot_1 = require("./BaseBot");
const inversify_config_1 = require("../services/inversify.config");
const types_1 = require("../services/types");
let ProofOfConceptBot = class ProofOfConceptBot extends BaseBot_1.BaseBot {
    constructor() {
        super();
        this.status = {
            name: "with new features.",
            type: "PLAYING"
        };
    }
    async onReady() {
        var _a, _b;
        await this.ls.log("Running onReady...", `Logged in as ${(_a = this.client.user) === null || _a === void 0 ? void 0 : _a.tag}!`);
        await this.ls.debug("Debug logs are showing!", "Debug Status");
        (_b = this.client.user) === null || _b === void 0 ? void 0 : _b.setActivity(this.status);
        await this.scrimStateService.onReady();
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ProofOfConceptBot.prototype, "client", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ProofOfConceptBot.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], ProofOfConceptBot.prototype, "scrimStateService", void 0);
__decorate([
    (0, discord_1.On)("ready"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ProofOfConceptBot.prototype, "onReady", null);
ProofOfConceptBot = __decorate([
    (0, discord_1.Discord)("!", {
        import: [
            Path.join(__dirname, "commands", "ProofOfConcept", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Emilio", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Emilia", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Administration", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Fun", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Informational", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Management", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Scrim", `*.command${constants_1.fileExtension}`),
            Path.join(__dirname, "commands", "Replays", `*.command${constants_1.fileExtension}`)
        ]
    }),
    __metadata("design:paramtypes", [])
], ProofOfConceptBot);
exports.ProofOfConceptBot = ProofOfConceptBot;
