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
exports.AuthenticationTierInput = exports.authenticationTierToString = exports.AuthenticationTier = void 0;
const type_graphql_1 = require("type-graphql");
// Do not assign strings to these enum values, they must be numbers for auth level comparison
var AuthenticationTier;
(function (AuthenticationTier) {
    /**
     * MLEDB Developer Team
     */
    AuthenticationTier[AuthenticationTier["ADMIN"] = 0] = "ADMIN";
    /**
     * MLE Council and Leadership Members
     */
    AuthenticationTier[AuthenticationTier["COUNCIL"] = 1] = "COUNCIL";
    /**
     * League Operations
     */
    AuthenticationTier[AuthenticationTier["LO"] = 2] = "LO";
    /**
     * Franchise Manager
     */
    AuthenticationTier[AuthenticationTier["FRANCHISE_MANAGER"] = 3] = "FRANCHISE_MANAGER";
    /**
     * General Managers, Assistant General Managers
     */
    AuthenticationTier[AuthenticationTier["FRANCHISE_STAFF"] = 4] = "FRANCHISE_STAFF";
    /**
     * Team Captains
     */
    AuthenticationTier[AuthenticationTier["CAPTAIN"] = 5] = "CAPTAIN";
    /**
     * MLE Players (Post FA Processing)
     */
    AuthenticationTier[AuthenticationTier["PLAYER"] = 6] = "PLAYER";
    /**
     * Former Players, New Players (Pre FA Processing)
     */
    AuthenticationTier[AuthenticationTier["COMMUNITY_MEMBER"] = 7] = "COMMUNITY_MEMBER";
})(AuthenticationTier = exports.AuthenticationTier || (exports.AuthenticationTier = {}));
function authenticationTierToString(authTier) {
    switch (authTier) {
        case AuthenticationTier.ADMIN: return "Admin";
        case AuthenticationTier.COUNCIL: return "Council";
        case AuthenticationTier.LO: return "League Operations";
        case AuthenticationTier.FRANCHISE_MANAGER: return "Franchise Manager";
        case AuthenticationTier.FRANCHISE_STAFF: return "Franchise Staff";
        case AuthenticationTier.CAPTAIN: return "Captain";
        case AuthenticationTier.PLAYER: return "Player";
        case AuthenticationTier.COMMUNITY_MEMBER: return "Community Member";
    }
}
exports.authenticationTierToString = authenticationTierToString;
let AuthenticationTierInput = class AuthenticationTierInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => AuthenticationTier),
    __metadata("design:type", Number)
], AuthenticationTierInput.prototype, "authenticationTier", void 0);
AuthenticationTierInput = __decorate([
    (0, type_graphql_1.InputType)()
], AuthenticationTierInput);
exports.AuthenticationTierInput = AuthenticationTierInput;
(0, type_graphql_1.registerEnumType)(AuthenticationTier, {
    name: "AuthenticationTier"
});
