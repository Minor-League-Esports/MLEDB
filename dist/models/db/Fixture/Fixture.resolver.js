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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FixtureResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Fixture_type_1 = require("./Fixture.type");
const Fixture_inputs_1 = require("./Fixture.inputs");
const League_1 = require("../Enums/League");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
let FixtureResolver = class FixtureResolver {
    async series(fixture, league) {
        if (league) {
            return fixture.series.getItems().filter(s => s.league.toLowerCase() === league.toLowerCase());
        }
        else {
            return fixture.series.getItems();
        }
    }
    // Return all instances of Fixture
    async allFixtures() {
        return this.fixtureService.getAllFixtures(true);
    }
    async fixture(id) {
        return this.fixtureService.getFixtureById(id, true);
    }
    async fixtures(q) {
        return this.fixtureService.getFixtures(q, true);
    }
    async createFixture(data) {
        return this.fixtureService.createFixture(data);
    }
    async updateFixture(data, id) {
        return this.fixtureService.updateFixture(data, id);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], FixtureResolver.prototype, "fixtureService", void 0);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __param(1, (0, type_graphql_1.Arg)("league", { nullable: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Fixture_type_1.Fixture, String]),
    __metadata("design:returntype", Promise)
], FixtureResolver.prototype, "series", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Fixture_type_1.Fixture]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FixtureResolver.prototype, "allFixtures", null);
__decorate([
    (0, type_graphql_1.Query)(() => Fixture_type_1.Fixture),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], FixtureResolver.prototype, "fixture", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Fixture_type_1.Fixture]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Fixture_inputs_1.FixtureQuery]),
    __metadata("design:returntype", Promise)
], FixtureResolver.prototype, "fixtures", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Fixture_type_1.Fixture),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Fixture_inputs_1.FixtureInput]),
    __metadata("design:returntype", Promise)
], FixtureResolver.prototype, "createFixture", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Fixture_type_1.Fixture),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Fixture_inputs_1.FixtureInput, Number]),
    __metadata("design:returntype", Promise)
], FixtureResolver.prototype, "updateFixture", null);
FixtureResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Fixture_type_1.Fixture)
], FixtureResolver);
exports.FixtureResolver = FixtureResolver;
