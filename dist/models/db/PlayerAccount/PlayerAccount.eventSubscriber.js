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
exports.PlayerAccountEventSubscriber = void 0;
const core_1 = require("@mikro-orm/core");
const PlayerAccount_type_1 = require("./PlayerAccount.type");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let PlayerAccountEventSubscriber = class PlayerAccountEventSubscriber {
    getSubscribedEntities() {
        return [PlayerAccount_type_1.PlayerAccount];
    }
    async afterCreate(args) {
        await this.ls.log(`
${args.entity.player.name} has added a new account!
Tracker: ${args.entity.tracker}
PlatformId: ${args.entity.platformId}
            `, "New account added!");
    }
    async afterUpdate(args) {
        await this.ls.log(`
${args.entity.player.name} has updated an account.
Tracker: ${args.entity.tracker}
PlatformId: ${args.entity.platformId}
            `, "Account updated.");
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], PlayerAccountEventSubscriber.prototype, "ls", void 0);
PlayerAccountEventSubscriber = __decorate([
    (0, core_1.Subscriber)()
], PlayerAccountEventSubscriber);
exports.PlayerAccountEventSubscriber = PlayerAccountEventSubscriber;
