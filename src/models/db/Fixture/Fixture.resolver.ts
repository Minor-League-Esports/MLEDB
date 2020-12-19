import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {Fixture} from "./Fixture.type";
import {FixtureInput, FixtureQuery} from "./Fixture.inputs";
import {League} from "../Enums/League";
import {IFixtureService} from "../../../services/Fixture/FixtureService";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";


@Resolver(of => Fixture)
export class FixtureResolver {
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;

    @FieldResolver()
    async series(@Root() fixture: Fixture, @Arg("league", {nullable: true}) league: League) {
        if (league) {
            return fixture.series.getItems().filter(s => s.league.toLowerCase() === league.toLowerCase())
        } else {
            return fixture.series;
        }
    }

    // Return all instances of Fixture
    @Query(() => [Fixture])
    async allFixtures() {
        return this.fixtureService.getAllFixtures(true);
    }

    @Query(() => Fixture)
    async fixture(@Arg("id") id: number) {
        return this.fixtureService.getFixtureById(id, true);
    }

    @Query(() => [Fixture])
    async fixtures(@Arg("q") q: FixtureQuery) {
        return this.fixtureService.getFixtures(q, true);
    }

    @Mutation(() => Fixture)
    async createFixture(@Arg("data") data: FixtureInput) {
        return this.fixtureService.createFixture(data);
    }

    @Mutation(() => Fixture)
    async updateFixture(@Arg("data") data: FixtureInput, @Arg("id") id: number) {
        return this.fixtureService.updateFixture(data, id);
    }
}