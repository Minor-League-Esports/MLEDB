import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {MatchInput} from "./Match.inputs";
import {Fixture} from "../Fixture/Fixture.type";
import {Season} from "../Season/Season.type";
import {Map} from "../Enums/Map";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
@Unique({properties: ["season", "matchNumber"]})
export class Match extends BaseEntity{
    constructor(input: MatchInput) {
        super();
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

    @Property({columnType: "boolean"})
    @Field(() => Boolean)
    isDoubleHeader: boolean;

    @ManyToOne(() => Season, {fieldName: "season"})
    @Field(() => Season)
    season: Season;

    @Property()
    @Field(() => Number)
    matchNumber: number;

    @Property({default: Map.CHAMPIONS_FIELD})
    @Field(() => Map)
    map: Map;

    @OneToMany(() => Fixture, f => f.match)
    @Field(() => [Fixture])
    fixtures = new Collection<Fixture>(this);

    @Property()
    @Field(() => String)
    ballchasingGroupId: string;
}