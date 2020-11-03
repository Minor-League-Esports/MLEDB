import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {SeasonInput} from "./Season.inputs";

@Entity()
@ObjectType()
export class Season {
    constructor(input: SeasonInput){
        /*
            Assign all values from your CreateSeasonInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Property()
    @Field(()=>Number)
    seasonNumber: number;

    @Property()
    @Field(()=>Date)
    startDate: Date;

    @Property()
    @Field(()=>Date)
    endDate: Date;
}