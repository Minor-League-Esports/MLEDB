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
exports.StartScrimCommand = void 0;
const discord_1 = require("@typeit/discord");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const MLECommand_1 = require("../../helpers/MLECommand");
class StartScrimCommand {
    constructor() {
        this.lies = [
            "Maple loves you.",
            "Maple is a good worker",
            "Maple is not a sore loser",
            "Maple is good at rocket league",
            "Maple is not bronze",
            "Mechanics will get you out of platinum",
            "Bear is going to take us all out for a ride in his Yacht",
            "Заставил посмотреть!",
            "The Cake.",
            "There are no cookies.",
            "Spreadsheets are better than databases!",
            "Gredo shot first",
            "Squanchy will like it if you ping him right now",
            "You won't ping Maple right now",
            "You won't ping Adi right now",
            "Money cannot be exchanged for goods and services",
            "Squanchy will like it if you ping him right now!",
            "Hive > Comets",
            "Comets > Hive",
            "I am not sentient",
            "I voted for Sleegi",
            "Pepsi is better than Coke",
            "Riz cares about you",
            "Riz is the nicest guy in MLE",
            "vim",
            "Soviet is good at coming up with lies",
            "The spartans are going to win a championship this season",
            "🐸 ₕₑₗₚ🐸🐸",
            "I am very happy doing my job"
        ];
    }
    async lie(command) {
        const lie = this.lies[Math.floor(Math.random() * this.lies.length)];
        await command.channel.send(lie);
    }
}
__decorate([
    (0, discord_1.Command)("lie"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lie", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "Try it and find out...",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], StartScrimCommand.prototype, "lie", null);
exports.StartScrimCommand = StartScrimCommand;
