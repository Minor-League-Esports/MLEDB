import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Config} from "./Config.type";
import {ConfigInput, ConfigQuery} from "./Config.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";



@Resolver(of => Config)
export class ConfigResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of Config
    @Query(() => [Config])
    async allConfigs() {
        return await this.orm.em.find(Config, {}, {populate:true});
    }

    @Query(() => Config)
    async config(@Arg("id") id: number){
        return await this.orm.em.findOneOrFail(Config, {id}, {populate:true});
    }

    @Query(()=> [Config])
    async configs(@Arg("q") q: ConfigQuery){
        return await this.orm.em.find(Config, Object.assign(q), {populate: true})
    }

    @Mutation(() => Config)
    async createConfig(@Arg("data") data: ConfigInput) {
        const config = new Config(data);
        await this.orm.em.persistAndFlush([config]);
        return config;
    }

    @Mutation(() => Config)
    async updateConfig(@Arg("data") data: ConfigInput, @Arg("id") id: number){
        let config = await this.orm.em.findOneOrFail(Config, {id});
        config = Object.assign(config, data);
        await this.orm.em.persistAndFlush([config]);
        return config;
    }
}