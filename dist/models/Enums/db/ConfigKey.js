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
exports.ConfigKeyInput = exports.ConfigKeyDocs = exports.ConfigKey = void 0;
const type_graphql_1 = require("type-graphql");
var ConfigKey;
(function (ConfigKey) {
    ConfigKey["SCRIMS_ENABLED"] = "SCRIMS_ENABLED";
    ConfigKey["SCRIM_POINTS_MULTIPLIER"] = "SCRIM_POINTS_MULTIPLIER";
})(ConfigKey = exports.ConfigKey || (exports.ConfigKey = {}));
exports.ConfigKeyDocs = {
    [ConfigKey.SCRIMS_ENABLED]: "Whether or not players are able to start new scrim queues using the !q command. This value should be either `true` or `false`.",
    [ConfigKey.SCRIM_POINTS_MULTIPLIER]: "A multiplier to be applied to all scrim points gained by any player when a scrim is completed. This value should be a `Number`.",
};
let ConfigKeyInput = class ConfigKeyInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => ConfigKey),
    __metadata("design:type", String)
], ConfigKeyInput.prototype, "ConfigKey", void 0);
ConfigKeyInput = __decorate([
    (0, type_graphql_1.InputType)()
], ConfigKeyInput);
exports.ConfigKeyInput = ConfigKeyInput;
(0, type_graphql_1.registerEnumType)(ConfigKey, {
    name: "ConfigKey"
});
