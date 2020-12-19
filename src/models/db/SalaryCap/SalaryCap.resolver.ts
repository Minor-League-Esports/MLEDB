import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {SalaryCap} from "./SalaryCap.type";
import {SalaryCapInput, SalaryCapQuery} from "./SalaryCap.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";



@Resolver(of => SalaryCap)
export class SalaryCapResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of SalaryCap
    @Query(() => [SalaryCap])
    async allSalaryCaps() {
        return await this.orm.em.find(SalaryCap, {}, {populate:true});
    }

    @Query(() => SalaryCap)
    async salaryCap(@Arg("id") id: number){
        return await this.orm.em.findOneOrFail(SalaryCap, {id}, {populate:true});
    }

    @Query(()=> [SalaryCap])
    async salaryCaps(@Arg("q") q: SalaryCapQuery){
        return await this.orm.em.find(SalaryCap, Object.assign(q), {populate: true})
    }

    @Mutation(() => SalaryCap)
    async createSalaryCap(@Arg("data") data: SalaryCapInput) {
        const salaryCap = new SalaryCap(data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }

    @Mutation(() => SalaryCap)
    async updateSalaryCap(@Arg("data") data: SalaryCapInput, @Arg("id") id: number){
        let salaryCap = await this.orm.em.findOneOrFail(SalaryCap, {id});
        salaryCap = Object.assign(salaryCap, data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }
}