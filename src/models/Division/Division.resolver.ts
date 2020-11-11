import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Division} from "./Division.type";
import {DivisionInput} from "./Division.inputs";
import {getORM} from "../../ORMFactory";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {MikroORM} from "@mikro-orm/core";
import {injectable} from "inversify";



@Resolver(of => Division)
@injectable()
export class DivisionResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;
    
    // Return all instances of Division
    @Query(() => [Division])
    async allDivisions() {
        return await this.orm.em.find(Division, {}, {populate:true});
    }

    @Query(() => Division)
    async division(@Arg("name") name: string){
        return await this.orm.em.findOneOrFail(Division, {name}, {populate:true});
    }


    @Mutation(() => Division)
    async createDivision(@Arg("data") data: DivisionInput) {
        const division = new Division(data);
        await this.orm.em.persistAndFlush([division]);
        return division;
    }

    @Mutation(() => Division)
    async updateDivision(@Arg("data") data: DivisionInput, @Arg("name") name: string){
        const orm = await getORM();
        let division = await orm.em.findOneOrFail(Division, {name});
        division = Object.assign(division, data);
        await orm.em.persistAndFlush([division]);
        return division;
    }
}