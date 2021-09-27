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
exports.ChannelTypeInput = exports.ChannelType = void 0;
const type_graphql_1 = require("type-graphql");
var ChannelType;
(function (ChannelType) {
    // Special Cases
    // These are either abstract or hard-coded
    ChannelType[ChannelType["DIRECT_MESSAGE"] = 0] = "DIRECT_MESSAGE";
    ChannelType[ChannelType["FALLBACK"] = 1] = "FALLBACK";
    // Concrete Channel Types
    // i.e. #looking-for-game
    ChannelType[ChannelType["GENERAL"] = 2] = "GENERAL";
    ChannelType[ChannelType["DEBUG"] = 3] = "DEBUG";
    // Scrim Channel Types
    // Used for queuing / signing up / reporting
    ChannelType[ChannelType["OPEN_SCRIMS_DEFAULT"] = 4] = "OPEN_SCRIMS_DEFAULT";
    ChannelType[ChannelType["PENDING_SCRIMS_DEFAULT"] = 5] = "PENDING_SCRIMS_DEFAULT";
    ChannelType[ChannelType["REPORT_CARD_DEFAULT"] = 10] = "REPORT_CARD_DEFAULT";
    ChannelType[ChannelType["OPEN_SCRIMS_FOUNDATION"] = 11] = "OPEN_SCRIMS_FOUNDATION";
    ChannelType[ChannelType["PENDING_SCRIMS_FOUNDATION"] = 12] = "PENDING_SCRIMS_FOUNDATION";
    ChannelType[ChannelType["OPEN_SCRIMS_ACADEMY"] = 13] = "OPEN_SCRIMS_ACADEMY";
    ChannelType[ChannelType["PENDING_SCRIMS_ACADEMY"] = 14] = "PENDING_SCRIMS_ACADEMY";
    ChannelType[ChannelType["OPEN_SCRIMS_CHAMPION"] = 15] = "OPEN_SCRIMS_CHAMPION";
    ChannelType[ChannelType["PENDING_SCRIMS_CHAMPION"] = 16] = "PENDING_SCRIMS_CHAMPION";
    ChannelType[ChannelType["OPEN_SCRIMS_MASTER"] = 17] = "OPEN_SCRIMS_MASTER";
    ChannelType[ChannelType["PENDING_SCRIMS_MASTER"] = 18] = "PENDING_SCRIMS_MASTER";
    ChannelType[ChannelType["OPEN_SCRIMS_PREMIER"] = 19] = "OPEN_SCRIMS_PREMIER";
    ChannelType[ChannelType["PENDING_SCRIMS_PREMIER"] = 20] = "PENDING_SCRIMS_PREMIER";
    //add enums here for League_Report_Card_Foundation, assign a value start at 21
    ChannelType[ChannelType["LEAGUE_REPORT_CARD_FOUNDATION"] = 21] = "LEAGUE_REPORT_CARD_FOUNDATION";
    ChannelType[ChannelType["LEAGUE_REPORT_CARD_ACADEMY"] = 22] = "LEAGUE_REPORT_CARD_ACADEMY";
    ChannelType[ChannelType["LEAGUE_REPORT_CARD_CHAMPION"] = 23] = "LEAGUE_REPORT_CARD_CHAMPION";
    ChannelType[ChannelType["LEAGUE_REPORT_CARD_MASTER"] = 24] = "LEAGUE_REPORT_CARD_MASTER";
    ChannelType[ChannelType["LEAGUE_REPORT_CARD_PREMIER"] = 25] = "LEAGUE_REPORT_CARD_PREMIER";
    ChannelType[ChannelType["TRANSACTIONS"] = 6] = "TRANSACTIONS";
    ChannelType[ChannelType["MATCH_TIMES"] = 99] = "MATCH_TIMES";
    ChannelType[ChannelType["LO_NOTIFS"] = 100] = "LO_NOTIFS";
})(ChannelType = exports.ChannelType || (exports.ChannelType = {}));
let ChannelTypeInput = class ChannelTypeInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => ChannelType),
    __metadata("design:type", Number)
], ChannelTypeInput.prototype, "channeltype", void 0);
ChannelTypeInput = __decorate([
    (0, type_graphql_1.InputType)()
], ChannelTypeInput);
exports.ChannelTypeInput = ChannelTypeInput;
(0, type_graphql_1.registerEnumType)(ChannelType, {
    name: "ChannelType"
});
