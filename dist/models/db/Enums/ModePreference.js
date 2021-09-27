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
exports.ModePreferenceInput = exports.ModePreference = void 0;
const type_graphql_1 = require("type-graphql");
var ModePreference;
(function (ModePreference) {
    ModePreference["DOUBLES_ONLY"] = "DOUBLES_ONLY";
    ModePreference["STANDARD_ONLY"] = "STANDARD_ONLY";
    ModePreference["BOTH"] = "BOTH";
    ModePreference["PREFER_2S"] = "PREFER_2S";
    ModePreference["PREFER_3S"] = "PREFER_3S";
})(ModePreference = exports.ModePreference || (exports.ModePreference = {}));
let ModePreferenceInput = class ModePreferenceInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => ModePreference),
    __metadata("design:type", String)
], ModePreferenceInput.prototype, "modepreference", void 0);
ModePreferenceInput = __decorate([
    (0, type_graphql_1.InputType)()
], ModePreferenceInput);
exports.ModePreferenceInput = ModePreferenceInput;
(0, type_graphql_1.registerEnumType)(ModePreference, {
    name: "ModePreference"
});
