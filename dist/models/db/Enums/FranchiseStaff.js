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
exports.FranchiseStaffInput = exports.positionToStringAbbr = exports.stringToPosition = exports.positionToString = exports.FranchiseStaff = void 0;
const type_graphql_1 = require("type-graphql");
var FranchiseStaff;
(function (FranchiseStaff) {
    FranchiseStaff[FranchiseStaff["FRANCHISE_MANAGER"] = 1] = "FRANCHISE_MANAGER";
    FranchiseStaff[FranchiseStaff["GENERAL_MANAGER"] = 2] = "GENERAL_MANAGER";
    FranchiseStaff[FranchiseStaff["ASSISTANT_GENERAL_MANAGER"] = 3] = "ASSISTANT_GENERAL_MANAGER";
    FranchiseStaff[FranchiseStaff["CAPTAIN"] = 4] = "CAPTAIN";
    FranchiseStaff[FranchiseStaff["PR_SUPPORT"] = 5] = "PR_SUPPORT";
    FranchiseStaff[FranchiseStaff["NONE"] = 6] = "NONE";
})(FranchiseStaff = exports.FranchiseStaff || (exports.FranchiseStaff = {}));
function positionToString(position) {
    switch (position) {
        case FranchiseStaff.FRANCHISE_MANAGER:
            return "franchise manager";
        case FranchiseStaff.GENERAL_MANAGER:
            return "general manager";
        case FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
            return "assistant general manager";
        case FranchiseStaff.CAPTAIN:
            return "captain";
        case FranchiseStaff.PR_SUPPORT:
            return "pr support";
        case FranchiseStaff.NONE:
            return "none";
    }
}
exports.positionToString = positionToString;
function stringToPosition(name) {
    switch (name.toLowerCase()) {
        case "franchise manager":
            return FranchiseStaff.FRANCHISE_MANAGER;
        case "general manager":
            return FranchiseStaff.GENERAL_MANAGER;
        case "assistant general manager":
            return FranchiseStaff.ASSISTANT_GENERAL_MANAGER;
        case "captain":
            return FranchiseStaff.CAPTAIN;
        case "pr support":
            return FranchiseStaff.PR_SUPPORT;
        default:
            return FranchiseStaff.NONE;
    }
}
exports.stringToPosition = stringToPosition;
function positionToStringAbbr(position) {
    switch (position) {
        case FranchiseStaff.FRANCHISE_MANAGER:
            return "fm";
        case FranchiseStaff.GENERAL_MANAGER:
            return "gm";
        case FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
            return "agm";
        case FranchiseStaff.CAPTAIN:
            return "capt";
        case FranchiseStaff.PR_SUPPORT:
            return "pr";
        case FranchiseStaff.NONE:
            return "none";
    }
}
exports.positionToStringAbbr = positionToStringAbbr;
let FranchiseStaffInput = class FranchiseStaffInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => FranchiseStaff),
    __metadata("design:type", Number)
], FranchiseStaffInput.prototype, "role", void 0);
FranchiseStaffInput = __decorate([
    (0, type_graphql_1.InputType)()
], FranchiseStaffInput);
exports.FranchiseStaffInput = FranchiseStaffInput;
(0, type_graphql_1.registerEnumType)(FranchiseStaff, {
    name: "FranchiseStaff"
});
