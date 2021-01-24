import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Unique} from "@mikro-orm/core";
import {FixtureInput} from "./Fixture.inputs";
import {Team} from "../Team/Team.type";
import {Match} from "../Match/Match.type";
import {Series} from "../Series/Series.type";
import {Mode} from "../Enums/Mode";

@Entity()
@ObjectType()
@Unique({properties: ["home", "away", "match"]})
export class Fixture {
    constructor(input: FixtureInput) {
        /*
            Assign all values from your CreateFixtureInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @ManyToOne(() => Team)
    @Field(() => Team)
    home: Team;

    @ManyToOne(() => Team)
    @Field(() => Team)
    away: Team;

    @ManyToOne(() => Match)
    @Field(() => Match)
    match: Match;

    // TODO: this line is errored and I don't know how to fix it   -Riz
    // @ManyToOne(() => Mode)
    @Field(() => Mode)
    mode: Mode;

    @OneToMany(() => Series, s => s.fixture)
    @Field(() => [Series])
    series = new Collection<Series>(this);
}