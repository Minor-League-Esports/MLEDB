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
exports.OrgTeamInput = exports.orgTeamToString = exports.OrgTeam = void 0;
const type_graphql_1 = require("type-graphql");
var OrgTeam;
(function (OrgTeam) {
    OrgTeam[OrgTeam["MLEDB_ADMIN"] = 0] = "MLEDB_ADMIN";
    OrgTeam[OrgTeam["LEADERSHIP"] = 1] = "LEADERSHIP";
    OrgTeam[OrgTeam["COUNCIL"] = 2] = "COUNCIL";
    OrgTeam[OrgTeam["COORDINATOR"] = 3] = "COORDINATOR";
    OrgTeam[OrgTeam["LEAGUE_OPERATIONS"] = 4] = "LEAGUE_OPERATIONS";
    OrgTeam[OrgTeam["PRODUCTION"] = 5] = "PRODUCTION";
    OrgTeam[OrgTeam["MODERATORS"] = 6] = "MODERATORS";
    OrgTeam[OrgTeam["COMMUNITY"] = 7] = "COMMUNITY";
    OrgTeam[OrgTeam["MARKETING"] = 8] = "MARKETING";
    OrgTeam[OrgTeam["STATISTICS"] = 9] = "STATISTICS";
    OrgTeam[OrgTeam["SPONSORSHIP"] = 10] = "SPONSORSHIP";
    OrgTeam[OrgTeam["AFFILIATE_BROADCASTER"] = 11] = "AFFILIATE_BROADCASTER";
})(OrgTeam = exports.OrgTeam || (exports.OrgTeam = {}));
function orgTeamToString(orgTeam) {
    switch (orgTeam) {
        case OrgTeam.MLEDB_ADMIN: return "MLEDB Admin";
        case OrgTeam.LEADERSHIP: return "Leadership";
        case OrgTeam.COUNCIL: return "Council";
        case OrgTeam.COORDINATOR: return "Coordinator";
        case OrgTeam.LEAGUE_OPERATIONS: return "League Operations";
        case OrgTeam.PRODUCTION: return "Production";
        case OrgTeam.MODERATORS: return "Moderators";
        case OrgTeam.COMMUNITY: return "Community";
        case OrgTeam.MARKETING: return "Marketing";
        case OrgTeam.STATISTICS: return "Statistics";
        case OrgTeam.SPONSORSHIP: return "Sponsorship";
        case OrgTeam.AFFILIATE_BROADCASTER: return "Affiliate Broadcaster";
    }
}
exports.orgTeamToString = orgTeamToString;
let OrgTeamInput = class OrgTeamInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => OrgTeam),
    __metadata("design:type", Number)
], OrgTeamInput.prototype, "orgteam", void 0);
OrgTeamInput = __decorate([
    (0, type_graphql_1.InputType)()
], OrgTeamInput);
exports.OrgTeamInput = OrgTeamInput;
(0, type_graphql_1.registerEnumType)(OrgTeam, {
    name: "OrgTeam"
});
