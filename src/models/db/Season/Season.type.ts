import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, EntityData, OneToMany, PrimaryKey, Property} from "@mikro-orm/core";
import {SeasonInput} from "./Season.inputs";
import {Match} from "../Match/Match.type";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class Season extends BaseEntity{
    constructor(input: EntityData<Season>) {
        super();
        /*
            Assign all values from your CreateSeasonInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */

    @PrimaryKey()
    @Field(() => Number)
    seasonNumber: number;

    @Property()
    @Field(() => Date)
    startDate: Date;

    @Property()
    @Field(() => Date)
    endDate: Date;

    @Property({default: false})
    @Field(() => Boolean)
    rosterLocked: boolean;

    @OneToMany(() => Match, m => m.season)
    @Field(() => [Match])
    matches = new Collection<Match>(this);

    @Property({nullable: false})
    @Field(() => Number)
    weekLength: number;
}