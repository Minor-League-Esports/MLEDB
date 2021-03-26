import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {FixtureInput} from "./Fixture.inputs";
import {Team} from "../Team/Team.type";
import {Match} from "../Match/Match.type";
import {Series} from "../Series/Series.type";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
@Unique({properties: ["home", "away", "match"]})
export class Fixture extends BaseEntity{
    constructor(input: FixtureInput) {
        super();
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

    @Property({default: ""})
    channelId: string;

    @OneToMany(() => Series, s => s.fixture)
    @Field(() => [Series])
    series = new Collection<Series>(this);

    @Property()
    @Field(() => String)
    ballchasingGroupId: string;
}