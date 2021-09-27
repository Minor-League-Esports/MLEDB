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
exports.ModeInput = exports.modeToInt = exports.modeToString = exports.Mode = void 0;
const type_graphql_1 = require("type-graphql");
var Mode;
(function (Mode) {
    Mode["SOLO"] = "SOLO";
    Mode["DOUBLES"] = "DOUBLES";
    Mode["STANDARD"] = "STANDARD";
})(Mode = exports.Mode || (exports.Mode = {}));
function modeToString(mode) {
    switch (mode) {
        case Mode.SOLO:
            return "solos";
        case Mode.DOUBLES:
            return "doubles";
        case Mode.STANDARD:
            return "standard";
        default:
            return "n/a";
    }
}
exports.modeToString = modeToString;
function modeToInt(mode) {
    switch (mode) {
        case Mode.SOLO:
            return 1;
        case Mode.DOUBLES:
            return 2;
        case Mode.STANDARD:
            return 3;
        default:
            return 0;
    }
}
exports.modeToInt = modeToInt;
let ModeInput = class ModeInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Mode),
    __metadata("design:type", String)
], ModeInput.prototype, "mode", void 0);
ModeInput = __decorate([
    (0, type_graphql_1.InputType)()
], ModeInput);
exports.ModeInput = ModeInput;
(0, type_graphql_1.registerEnumType)(Mode, {
    name: "Mode"
});
