import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, OneToMany, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {MatchInput} from "./Match.inputs";
import {Fixture} from "../Fixture/Fixture.type";

@Entity()
@ObjectType()
@Unique({properties: ["season", "match_number"]})
export class Match {
    constructor(input: MatchInput) {
        /*
            Assign all values from your CreateMatchInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Property()
    @Field(() => Date)
    from: Date;

    @Property()
    @Field(() => Date)
    to: Date;

    @Property()
    @Field(() => Boolean)
    isDoubleHeader: boolean;

    @Property()
    @Field(() => Number)
    season: number;

    @Property()
    @Field(() => Number)
    match_number: number;

    @OneToMany(() => Fixture, f => f.match)
    @Field(() => [Fixture])
    fixtures = new Collection<Fixture>(this);
}