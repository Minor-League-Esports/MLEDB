import {Field, InputType} from "type-graphql";
import {ManyToOne} from "@mikro-orm/core";
import {Team} from "../Team/Team.type";
import {Match} from "../Match/Match.type";

@InputType()
export class FixtureInput {
    /*
        Put your inputs here
    */
    @Field(()=>String, {nullable:true})
    home: string;

    @Field(()=>String, {nullable:true})
    away: string;

    @Field(()=>Number, {nullable:true})
    match: number;
}



@InputType()
export class FixtureQuery extends FixtureInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
