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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bot = void 0;
const discord_1 = require("@typeit/discord");
const path_1 = __importDefault(require("path"));
const MLECommand_1 = require("./helpers/MLECommand");
const constants_1 = require("../constants");
const inversify_config_1 = require("../services/inversify.config");
const types_1 = require("../services/types");
let Bot = class Bot {
    constructor() {
        this.ls.log("For Realsies bot initializing...");
    }
    async notFoundA(command) {
        await command.reply("Eat my bootie");
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], Bot.prototype, "ls", void 0);
__decorate([
    (0, discord_1.CommandNotFound)(),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], Bot.prototype, "notFoundA", null);
Bot = __decorate([
    (0, discord_1.Discord)("|", {
        import: path_1.default.join(__dirname, "commands", "ForRealsies", `*.command${constants_1.fileExtension}`)
    }),
    __metadata("design:paramtypes", [])
], Bot);
exports.Bot = Bot;
