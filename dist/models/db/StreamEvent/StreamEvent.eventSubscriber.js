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
exports.StreamEventEventSubscriber = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const StreamEvent_type_1 = require("./StreamEvent.type");
let StreamEventEventSubscriber = class StreamEventEventSubscriber {
    getSubscribedEntities() {
        return [StreamEvent_type_1.StreamEvent];
    }
    async afterCreate(args) {
        await this.updateSchedulingEmbed(args);
    }
    async beforeDelete(args) {
        await this.updateSchedulingEmbed(args);
    }
    async updateSchedulingEmbed(args) {
        core_1.RequestContext.create(args.em, async () => {
            var _a, _b, _c;
            await (0, core_1.wrap)(args.entity).init();
            if (!((_a = args.entity.series) === null || _a === void 0 ? void 0 : _a.fixture))
                throw new Error(`Newly created StreamEvent with id=${args.entity.id} has no associated series (${args.entity.series}) or fixture (${(_b = args.entity.series) === null || _b === void 0 ? void 0 : _b.fixture})`);
            const fixture = await this.fixtureService.getFixtureById((_c = args.entity.series) === null || _c === void 0 ? void 0 : _c.fixture.id, true);
            await this.schedulingChannelService.updatePinnedEmbed(fixture);
        });
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SchedulingChannelService),
    __metadata("design:type", Object)
], StreamEventEventSubscriber.prototype, "schedulingChannelService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], StreamEventEventSubscriber.prototype, "fixtureService", void 0);
StreamEventEventSubscriber = __decorate([
    (0, core_1.Subscriber)()
], StreamEventEventSubscriber);
exports.StreamEventEventSubscriber = StreamEventEventSubscriber;
