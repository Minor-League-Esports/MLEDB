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
exports.TimezoneInput = exports.Timezone = void 0;
const type_graphql_1 = require("type-graphql");
var Timezone;
(function (Timezone) {
    // US
    Timezone["US_HAWAII"] = "US_HAWAII";
    Timezone["US_ALASKA"] = "US_ALASKA";
    Timezone["US_PACIFIC"] = "US_PACIFIC";
    Timezone["US_CENTRAL"] = "US_CENTRAL";
    Timezone["US_EAST"] = "US_EAST";
    Timezone["US_ATLANTIC"] = "US_ATLANTIC";
    Timezone["US_MOUNTAIN"] = "US_MOUNTAIN";
    // EU
    Timezone["EU_WEST"] = "EU_WEST";
    Timezone["EU_CENTRAL"] = "EU_CENTRAL";
    Timezone["EU_EAST"] = "EU_EAST";
    //OCE 
    Timezone["OCE_WEST"] = "OCE_WEST";
    Timezone["OCE_CENTRAL"] = "OCE_CENTRAL";
    Timezone["OCE_EAST"] = "OCE_EAST";
    Timezone["OCE_NZ"] = "OCE_NZ";
    // Misc
    Timezone["UNKNOWN"] = "UNKNOWN";
})(Timezone = exports.Timezone || (exports.Timezone = {}));
let TimezoneInput = class TimezoneInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Timezone),
    __metadata("design:type", String)
], TimezoneInput.prototype, "timezone", void 0);
TimezoneInput = __decorate([
    (0, type_graphql_1.InputType)()
], TimezoneInput);
exports.TimezoneInput = TimezoneInput;
(0, type_graphql_1.registerEnumType)(Timezone, {
    name: "Timezone"
});
