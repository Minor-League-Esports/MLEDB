import {Field, InputType} from "type-graphql";

@InputType()
export class TeamBrandingInput {
    /*
        Put your inputs here
    */
}



@InputType()
export class TeamBrandingQuery extends TeamBrandingInput {
    @Field(()=>Number, {nullable: true})
    id: number

    @Field(()=> Number, {nullable: true})
    team: number;

    @Field(()=> String, {nullable: true})
    primaryColor: string;

    @Field(()=> String, {nullable: true})
    secondaryColor: string;

    @Field(()=> String, {nullable: true})
    logo: string;
}
