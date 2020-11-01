import {Field, InputType} from "type-graphql";
import {Division} from "../Division/Division.type";

@InputType()
export class TeamInput {
    /*
        Put your inputs here
    */
    @Field(()=>String, {nullable:true})
    name: string;

    @Field(()=>String, {nullable:true})
    division: string;

    @Field(()=>Number, {nullable:true})
    generalManager: number;

    @Field(()=>Number, {nullable:true})
    assistantGeneralManager: number;

    @Field(()=>Number, {nullable:true})
    prSupport: number
}

@InputType()
export class TeamQuery extends TeamInput{

}

