import { Field, InputType } from "type-graphql";
import { Conference } from "../Enums/Conference";

@InputType()
export class DivisionInput {
    /*
        Put your inputs here
    */
    @Field(() => String)
    name: string;

    @Field(() => Conference)
    conference: Conference;
}

@InputType()
export class DivisionQuery extends DivisionInput {}
