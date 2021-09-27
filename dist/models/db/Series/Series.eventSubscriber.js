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
exports.SeriesEventSubscriber = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const Series_type_1 = require("./Series.type");
let SeriesEventSubscriber = class SeriesEventSubscriber {
    getSubscribedEntities() {
        return [Series_type_1.Series];
    }
    async beforeUpdate(args) {
        if ((!args.entity.fixture && !args.entity.scrim) || (args.entity.fixture && args.entity.scrim)) {
            throw new Error("Constraint failed, either scrim or fixture must be defined, not neither or both.");
        }
    }
    async afterUpdate(args) {
        if (args.entity.fixture) {
            this.updateSchedulingEmbed(args);
        }
    }
    async updateSchedulingEmbed(args) {
        return new Promise(resolve => {
            core_1.RequestContext.create(args.em, async () => {
                await (0, core_1.wrap)(args.entity).init();
                if (!args.entity.fixture)
                    throw new Error(`Newly created StreamEvent with id=${args.entity.id} has no associated fixture (${args.entity.fixture})`);
                const fixture = await this.fixtureService.getFixtureById(args.entity.fixture.id, true);
                await this.schedulingChannelService.updatePinnedEmbed(fixture);
                resolve();
            });
        });
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], SeriesEventSubscriber.prototype, "fixtureService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SchedulingChannelService),
    __metadata("design:type", Object)
], SeriesEventSubscriber.prototype, "schedulingChannelService", void 0);
SeriesEventSubscriber = __decorate([
    (0, core_1.Subscriber)()
], SeriesEventSubscriber);
exports.SeriesEventSubscriber = SeriesEventSubscriber;
