import {inject, injectable} from "inversify";
import {Fixture} from "../../models/db/Fixture/Fixture.type";
import {FixtureInput, FixtureQuery} from "../../models/db/Fixture/Fixture.inputs";
import {TYPES} from "../types";
import {MikroORM} from "@mikro-orm/core";


export interface IFixtureService {
    getAllFixtures(populate?: boolean): Promise<Array<Fixture>>;

    getFixtureById(id: number, populate?: boolean): Promise<Fixture>;

    getFixtures(query: FixtureQuery, populate?: boolean): Promise<Array<Fixture>>;

    createFixture(data: FixtureInput): Promise<Fixture>;

    updateFixture(data: FixtureInput, id: number): Promise<Fixture>;

    getFixtureByChannelID(channelId: string, populate?: boolean): Promise<Fixture>;

}

@injectable()
export class FixtureService implements IFixtureService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllFixtures(populate?: boolean): Promise<Array<Fixture>> {
        return this.orm.em.find(Fixture, {}, {populate});
    }

    async getFixtureById(id: number, populate?: boolean): Promise<Fixture> {
        return this.orm.em.findOneOrFail(Fixture, {id}, {populate});

    }

    async getFixtures(query: FixtureQuery, populate?: boolean): Promise<Array<Fixture>> {
        return this.orm.em.find(Fixture, <any>query, {populate});
    }

    async createFixture(data: FixtureInput): Promise<Fixture> {
        const fixture = new Fixture(data);
        await this.orm.em.persistAndFlush([fixture]);
        return fixture;
    }

    async updateFixture(data: FixtureInput, id: number): Promise<Fixture> {
        let fixture = await this.orm.em.findOneOrFail(Fixture, {id});
        fixture = Object.assign(fixture, data);
        await this.orm.em.persistAndFlush([fixture]);
        return fixture;
    }

    getFixtureByChannelID(channelId: string, populate?: boolean): Promise<Fixture> {
        return this.orm.em.findOneOrFail(Fixture, {channelId}, {populate});
    }
}