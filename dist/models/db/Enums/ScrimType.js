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
exports.ScrimTypeInput = exports.scrimTypeToString = exports.ScrimType = void 0;
const type_graphql_1 = require("type-graphql");
var ScrimType;
(function (ScrimType) {
    ScrimType["BEST_OF"] = "BEST_OF";
    ScrimType["ROUND_ROBIN"] = "ROUND_ROBIN";
})(ScrimType = exports.ScrimType || (exports.ScrimType = {}));
function scrimTypeToString(scrimType) {
    return scrimType.toLowerCase().replace(/_/g, " ");
}
exports.scrimTypeToString = scrimTypeToString;
let ScrimTypeInput = class ScrimTypeInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => ScrimType),
    __metadata("design:type", String)
], ScrimTypeInput.prototype, "scrimType", void 0);
ScrimTypeInput = __decorate([
    (0, type_graphql_1.InputType)()
], ScrimTypeInput);
exports.ScrimTypeInput = ScrimTypeInput;
(0, type_graphql_1.registerEnumType)(ScrimType, {
    name: "ScrimType"
});
