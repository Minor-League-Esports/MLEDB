import {Field, InputType} from "type-graphql";

@InputType()
export class FootersInput {
    /*
        Put your inputs here
    */
}



@InputType()
export class FootersQuery extends FootersInput {
    @Field(()=>Number, {nullable: true})
    id: number

    @Field(() => String, {nullable: true})
    footer: string;
}
