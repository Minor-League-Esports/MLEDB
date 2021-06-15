import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { SalaryCap } from "./SalaryCap.type";
import { SalaryCapInput, SalaryCapQuery } from "./SalaryCap.inputs";
import { TYPES } from "../../../services/types";
import { lazyInject } from "../../../services/inversify.config";
import { MikroORM } from "@mikro-orm/core";

@Resolver(() => SalaryCap)
export class SalaryCapResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of SalaryCap
    @Query(() => [SalaryCap])
    async allSalaryCaps(): Promise<any> {
        return await this.orm.em.find(SalaryCap, {}, { populate: true });
    }

    @Query(() => SalaryCap)
    async salaryCap(@Arg("id") id: number): Promise<any> {
        return await this.orm.em.findOneOrFail(SalaryCap, { id }, { populate: true });
    }

    @Query(() => [SalaryCap])
    async salaryCaps(@Arg("q") q: SalaryCapQuery): Promise<any> {
        return await this.orm.em.find(SalaryCap, Object.assign(q), {
            populate: true,
        });
    }

    @Mutation(() => SalaryCap)
    async createSalaryCap(@Arg("data") data: SalaryCapInput): Promise<SalaryCap> {
        const salaryCap = new SalaryCap(data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }

    @Mutation(() => SalaryCap)
    async updateSalaryCap(@Arg("data") data: SalaryCapInput, @Arg("id") id: number): Promise<any> {
        let salaryCap = await this.orm.em.findOneOrFail(SalaryCap, { id });
        salaryCap = Object.assign(salaryCap, data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }
}
