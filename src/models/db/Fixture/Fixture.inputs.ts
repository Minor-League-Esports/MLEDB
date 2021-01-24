import {Field, InputType} from "type-graphql";
import {Mode} from "../Enums/Mode";

@InputType()
export class FixtureInput {
    /*
        Put your inputs here
    */
    @Field(() => String, {nullable: true})
    home: string;

    @Field(() => String, {nullable: true})
    away: string;

    @Field(() => Number, {nullable: true})
    match: number;

    @Field(() => Mode, {nullable: true})
    mode: Mode;
}


@InputType()
export class FixtureQuery extends FixtureInput {
    @Field(() => Number, {nullable: true})
    id: number
}
