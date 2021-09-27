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
var PlayerHistory_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlayerHistory = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const PlayerHistory_inputs_1 = require("./PlayerHistory.inputs");
const Player_type_1 = require("../Player/Player.type");
let PlayerHistory = PlayerHistory_1 = class PlayerHistory extends Player_type_1.PlayerCore {
    constructor(input) {
        /*
            Assign all values from your CreatePlayerHistoryInput here
        */
        super();
        if (input)
            Object.assign(this, input);
    }
    static create(input) {
        let output = new PlayerHistory_1();
        output = Object.assign(output, input);
        return output;
    }
};
__decorate([
    (0, core_1.Property)({ defaultRaw: "CURRENT_TIMESTAMP", columnType: "timestamp", onCreate: () => new Date() }),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], PlayerHistory.prototype, "timestamp", void 0);
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerHistory.prototype, "historyId", void 0);
PlayerHistory = PlayerHistory_1 = __decorate([
    (0, core_1.Entity)({ tableName: "player_history" }),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [PlayerHistory_inputs_1.PlayerHistoryInput])
], PlayerHistory);
exports.PlayerHistory = PlayerHistory;
