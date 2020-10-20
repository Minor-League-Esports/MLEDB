import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Division} from "./Division.type";
import {DivisionInput} from "./Division.inputs";
import {orm} from "../../index";



@Resolver(of => Division)
export class DivisionResolver {

    // Return all instances of Division
    @Query(() => [Division])
    async allDivisions() {
        return await orm.em.find(Division, {}, {populate:true});
    }

    @Query(() => Division)
    async division(@Arg("name") name: string){
        return await orm.em.findOneOrFail(Division, {name}, {populate:true});
    }


    @Mutation(() => Division)
    async createDivision(@Arg("data") data: DivisionInput) {
        const division = new Division(data);
        await orm.em.persistAndFlush([division]);
        return division;
    }

    @Mutation(() => Division)
    async updateDivision(@Arg("data") data: DivisionInput, @Arg("name") name: string){
        let division = await orm.em.findOneOrFail(Division, {name});
        division = Object.assign(division, data);
        await orm.em.persistAndFlush([division]);
        return division;
    }
}