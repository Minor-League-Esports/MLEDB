import {Field, InputType} from "type-graphql";

@InputType()
export class LeagueBrandingInput {
    /*
        Put your inputs here
    */
}



@InputType()
export class LeagueBrandingQuery extends LeagueBrandingInput {
    @Field(()=>Number, {nullable: true})
    id: number

    @Field(()=> String, {nullable: true})
    league: string

    @Field(()=> String, {nullable: true})
    color: string;

    @Field(()=> String, {nullable: true})
    badge: string;

}
