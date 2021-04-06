import { EntityData, FilterQuery, MikroORM } from "@mikro-orm/core";
import {inject, injectable} from "inversify";
import { Config } from "../../models/db/Config/Config.type";
import { ConfigKey } from "../../models/Enums/db/ConfigKey";
import {TYPES} from "../types";

export interface IConfigService {

    getConfigByKey(key: ConfigKey): Promise<Config | null>;

    setConfig(key: ConfigKey, value: string): Promise<void>;

    delConfig(key: ConfigKey): Promise<void>;

}

@injectable()
export class ConfigService implements IConfigService {

    async getConfigByKey(key: ConfigKey): Promise<Config | null> {
        const found = (await this.getConfig({ key }));
        if (!found || !found.length) return null;
        return found[0];
    }

    async setConfig(key: ConfigKey, value: string): Promise<void> {
        const found = (await this.getConfig({ key }));
        if (!found || !found.length) this.createConfig({key, value});
        else this.updateConfig({key, value}, found[0].id);
    }

    async delConfig(key: ConfigKey): Promise<void> {
        const found = (await this.getConfig({ key }));
        if (!found || !found.length) return;
        else this.deleteConfig(found[0].id);
    }

    ////////////////////////////////////////////////////////////////////

    @inject(TYPES.ORM) orm: MikroORM;

    async getAllConfig(populate = false): Promise<Array<Config>> {
        return this.orm.em.find(Config, {}, {populate});
    }

    async getConfigById(id: number, populate = false): Promise<Config> {
        return this.orm.em.findOneOrFail(Config, {id}, {populate});
    }

    async getConfig(query: FilterQuery<Config>, populate = false): Promise<Array<Config>> {
        return this.orm.em.find(Config, <any>query, {populate});
    }

    async createConfig(data: EntityData<Config>): Promise<Config> {
        const playerStats = new Config(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updateConfig(data: EntityData<Config>, id: number): Promise<Config> {
        let playerStats = await this.orm.em.findOneOrFail(Config, {id});
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async deleteConfig(id: number): Promise<void> {
        const config = await this.getConfigById(id);
        if (config) await this.orm.em.removeAndFlush(config);
    }

}