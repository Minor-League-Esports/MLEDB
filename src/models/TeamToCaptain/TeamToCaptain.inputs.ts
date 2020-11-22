import {Field, InputType} from "type-graphql";

@InputType()
export class TeamToCaptainInput {
    /*
        Put your inputs here
    */
}



@InputType()
export class TeamToCaptainQuery extends TeamToCaptainInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
