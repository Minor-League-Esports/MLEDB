import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Fixture} from "./Fixture.type";
import {FixtureInput, FixtureQuery} from "./Fixture.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => Fixture)
export class FixtureResolver {

    // Return all instances of Fixture
    @Query(() => [Fixture])
    async allFixtures() {
        return await (await getORM()).em.find(Fixture, {}, {populate:true});
    }

    @Query(() => Fixture)
    async fixture(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(Fixture, {id}, {populate:true});
    }

    @Query(()=> [Fixture])
    async fixtures(@Arg("q") q: FixtureQuery){
        return await (await getORM()).em.find(Fixture, Object.assign(q), {populate: true})
    }

    @Mutation(() => Fixture)
    async createFixture(@Arg("data") data: FixtureInput) {
        const fixture = new Fixture(data);
        await (await getORM()).em.persistAndFlush([fixture]);
        return fixture;
    }

    @Mutation(() => Fixture)
    async updateFixture(@Arg("data") data: FixtureInput, @Arg("id") id: number){
        let fixture = await (await getORM()).em.findOneOrFail(Fixture, {id});
        fixture = Object.assign(fixture, data);
        await (await getORM()).em.persistAndFlush([fixture]);
        return fixture;
    }
}