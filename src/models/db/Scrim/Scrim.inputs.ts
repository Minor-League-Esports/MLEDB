import {Field, InputType} from "type-graphql";
import {Mode} from "../Enums/Mode";

@InputType()
export class ScrimInput {
    /*
        Put your inputs here
    */
    @Field(()=>Mode)
    mode: Mode;

    @Field(()=>Number)
    author: number;
}



@InputType()
export class ScrimQuery extends ScrimInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
