import { inject, injectable } from "inversify";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { FixtureInput, FixtureQuery } from "../../models/db/Fixture/Fixture.inputs";
import { TYPES } from "../types";
import { MikroORM, Populate } from "@mikro-orm/core";

export interface IFixtureService {
    getAllFixtures(populate?: Populate<Fixture>): Promise<Array<Fixture>>;

    getFixtureById(id: number, populate?: Populate<Fixture>): Promise<Fixture>;

    getFixtures(query: FixtureQuery, populate?: Populate<Fixture>): Promise<Array<Fixture>>;

    createFixture(data: FixtureInput): Promise<Fixture>;

    updateFixture(data: FixtureInput, id: number): Promise<Fixture>;

    getFixtureByChannelID(channelId: string, populate?: Populate<Fixture>): Promise<Fixture>;
}

@injectable()
export class FixtureService implements IFixtureService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllFixtures(populate = false): Promise<Array<Fixture>> {
        return this.orm.em.find(Fixture, {}, { populate });
    }

    async getFixtureById(id: number, populate = false): Promise<Fixture> {
        return this.orm.em.findOneOrFail(Fixture, { id }, { populate });
    }

    async getFixtures(query: FixtureQuery, populate = false): Promise<Array<Fixture>> {
        return this.orm.em.find(Fixture, <any>query, { populate });
    }

    async createFixture(data: FixtureInput): Promise<Fixture> {
        const fixture = new Fixture(data);
        await this.orm.em.persistAndFlush([fixture]);
        return fixture;
    }

    async updateFixture(data: FixtureInput, id: number): Promise<Fixture> {
        let fixture = await this.orm.em.findOneOrFail(Fixture, { id });
        fixture = Object.assign(fixture, data);
        await this.orm.em.persistAndFlush([fixture]);
        return fixture;
    }

    async getFixtureByChannelID(channelId: string, populate = false): Promise<Fixture> {
        return this.orm.em.findOneOrFail(Fixture, { channelId }, { populate });
    }
}
