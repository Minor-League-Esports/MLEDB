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
exports.PlayerAccount = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const PlayerAccount_inputs_1 = require("./PlayerAccount.inputs");
const Player_type_1 = require("../Player/Player.type");
const Platform_1 = require("../Enums/Platform");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
const PsyonixApiResult_type_1 = require("../PsyonixApiResult/PsyonixApiResult.type");
let PlayerAccount = class PlayerAccount extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.apiResults = new core_1.Collection(this);
        /*
            Assign all values from your CreatePlayerAccountInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerAccount.prototype, "id", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Platform_1.Platform),
    __metadata("design:type", String)
], PlayerAccount.prototype, "platform", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], PlayerAccount.prototype, "tracker", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Player_type_1.Player, { default: -1 }),
    (0, type_graphql_1.Field)(() => Player_type_1.Player),
    __metadata("design:type", Player_type_1.Player)
], PlayerAccount.prototype, "player", void 0);
__decorate([
    (0, core_1.Property)({ default: "", columnType: "text", nullable: true }),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], PlayerAccount.prototype, "platformId", void 0);
__decorate([
    (0, core_1.OneToMany)({ entity: () => PsyonixApiResult_type_1.PsyonixApiResult, mappedBy: par => par.playerAccount }),
    __metadata("design:type", Object)
], PlayerAccount.prototype, "apiResults", void 0);
PlayerAccount = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["platformId", "platform"] }),
    (0, core_1.Unique)({ properties: ["tracker"] }),
    __metadata("design:paramtypes", [PlayerAccount_inputs_1.PlayerAccountInput])
], PlayerAccount);
exports.PlayerAccount = PlayerAccount;
