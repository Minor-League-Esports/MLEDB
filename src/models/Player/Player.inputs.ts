import {Field, InputType} from "type-graphql";
import {League} from "../Enums/League";

@InputType()
export class PlayerInput {
    /*
        Put your inputs here
    */
    @Field(()=>String, {nullable: true})
    name: string;

    @Field(()=>Number, {nullable: true})
    salary: number;

    @Field(()=>String, {nullable: true})
    team: string;

    @Field(()=>League, {nullable: true})
    league: League
}

@InputType()
export class PlayerQuery extends PlayerInput{
    @Field(()=>Number, {nullable: true})
    id: number
}
