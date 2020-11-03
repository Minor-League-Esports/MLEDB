import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Season} from "./Season.type";
import {SeasonInput, SeasonQuery} from "./Season.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => Season)
export class SeasonResolver {

    // Return all instances of Season
    @Query(() => [Season])
    async allSeasons() {
        return await (await getORM()).em.find(Season, {}, {populate:true});
    }

    @Query(() => Season)
    async season(@Arg("seasonNumber") seasonNumber: number){
        return await (await getORM()).em.findOneOrFail(Season, {seasonNumber}, {populate:true});
    }

    @Query(()=> [Season])
    async seasons(@Arg("q") q: SeasonQuery){
        return await (await getORM()).em.find(Season, Object.assign(q), {populate: true})
    }

    @Mutation(() => Season)
    async createSeason(@Arg("data") data: SeasonInput) {
        const season = new Season(data);
        await (await getORM()).em.persistAndFlush([season]);
        return season;
    }

    @Mutation(() => Season)
    async updateSeason(@Arg("data") data: SeasonInput, @Arg("seasonNumber") seasonNumber: number){
        let season = await (await getORM()).em.findOneOrFail(Season, {seasonNumber});
        season = Object.assign(season, data);
        await (await getORM()).em.persistAndFlush([season]);
        return season;
    }
}