import {Field, InputType} from "type-graphql";

@InputType()
export class ConfigInput {
    /*
        Put your inputs here
    */
}



@InputType()
export class ConfigQuery extends ConfigInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
