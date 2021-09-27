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
exports.FixtureService = void 0;
const inversify_1 = require("inversify");
const Fixture_type_1 = require("../../models/db/Fixture/Fixture.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let FixtureService = class FixtureService {
    async getAllFixtures(populate = false) {
        return this.orm.em.find(Fixture_type_1.Fixture, {}, { populate });
    }
    async getFixtureById(id, populate = false) {
        return this.orm.em.findOneOrFail(Fixture_type_1.Fixture, { id }, { populate });
    }
    async getFixtures(query, populate = false) {
        return this.orm.em.find(Fixture_type_1.Fixture, query, { populate });
    }
    async createFixture(data) {
        const fixture = new Fixture_type_1.Fixture(data);
        await this.orm.em.persistAndFlush([fixture]);
        return fixture;
    }
    async updateFixture(data, id) {
        let fixture = await this.orm.em.findOneOrFail(Fixture_type_1.Fixture, { id });
        fixture = Object.assign(fixture, data);
        await this.orm.em.persistAndFlush([fixture]);
        return fixture;
    }
    async getFixtureByChannelID(channelId, populate = false) {
        return this.orm.em.findOneOrFail(Fixture_type_1.Fixture, { channelId }, { populate });
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], FixtureService.prototype, "orm", void 0);
FixtureService = __decorate([
    (0, inversify_1.injectable)()
], FixtureService);
exports.FixtureService = FixtureService;
