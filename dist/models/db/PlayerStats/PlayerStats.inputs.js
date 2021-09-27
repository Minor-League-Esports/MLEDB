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
exports.PlayerStatsQuery = exports.PlayerStatsInput = void 0;
const type_graphql_1 = require("type-graphql");
const Platform_1 = require("../Enums/Platform");
let PlayerStatsInput = class PlayerStatsInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "replay", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "startTime", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "endTime", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "player", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], PlayerStatsInput.prototype, "carName", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "carId", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "steeringSensitivity", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], PlayerStatsInput.prototype, "playerId", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Platform_1.Platform),
    __metadata("design:type", String)
], PlayerStatsInput.prototype, "playerPlatform", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "cameraFov", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "cameraHeight", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "cameraPitch", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "cameraDistance", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "cameraStiffness", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "cameraSwivelSpeed", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "cameraTransitionSpeed", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "coreStatsId", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostPerMinute", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCollectedPerMinute", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostAverage", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCollected", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostStolen", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCollectedBig", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostStolenBig", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCollectedSmall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostStolenSmall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCountCollectedBig", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCountStolenBig", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCountCollectedSmall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostCountStolenSmall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostOverfill", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostOverfillStolen", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostWasted", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostTimeEmpty", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostPercentEmpty", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostTimeFull", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostPercentFull", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostTime0To25", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostTime25To50", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostTime50To75", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostTime75To100", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostPercent0To25", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostPercent25To50", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostPercent50To75", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "boostPercent75To100", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "avgDistanceToBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "avgDistanceToBallPossession", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "avgDistanceToBallNoPossession", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "avgDistanceToMates", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeDefensiveThird", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeNeutralThird", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeOffensiveThird", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeDefensiveHalf", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeOffensiveHalf", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeBehindBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeInfrontBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeMostBack", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeMostForward", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "goalsAgainstWhileLastDefender", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeClosestToBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "timeFarthestFromBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentDefensiveThird", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentOffensiveThird", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentNeutralThird", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentDefensiveHalf", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentOffensiveHalf", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentBehindBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentInfrontBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentMostBack", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentMostForward", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentClosestToBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "percentFarthestFromBall", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "demosInflicted", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsInput.prototype, "demosTaken", void 0);
PlayerStatsInput = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerStatsInput);
exports.PlayerStatsInput = PlayerStatsInput;
let PlayerStatsQuery = class PlayerStatsQuery extends PlayerStatsInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerStatsQuery.prototype, "id", void 0);
PlayerStatsQuery = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerStatsQuery);
exports.PlayerStatsQuery = PlayerStatsQuery;
