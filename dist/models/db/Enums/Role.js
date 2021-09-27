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
exports.RoleInput = exports.Role = void 0;
const type_graphql_1 = require("type-graphql");
var Role;
(function (Role) {
    Role["PlayerA"] = "PLAYERA";
    Role["PlayerB"] = "PLAYERB";
    Role["PlayerC"] = "PLAYERC";
    Role["PlayerD"] = "PLAYERD";
    Role["PlayerE"] = "PLAYERE";
    Role["PlayerF"] = "PLAYERF";
    Role["PlayerG"] = "PLAYERG";
    Role["PlayerH"] = "PLAYERH";
    Role["ReserveA"] = "RESERVEA";
    Role["ReserveB"] = "RESERVEB";
    Role["ReserveC"] = "RESERVEC";
    Role["NONE"] = "NONE";
})(Role = exports.Role || (exports.Role = {}));
let RoleInput = class RoleInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Role),
    __metadata("design:type", String)
], RoleInput.prototype, "role", void 0);
RoleInput = __decorate([
    (0, type_graphql_1.InputType)()
], RoleInput);
exports.RoleInput = RoleInput;
(0, type_graphql_1.registerEnumType)(Role, {
    name: "Role"
});
