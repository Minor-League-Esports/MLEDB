import { Field, InputType } from "type-graphql";
import { Mode } from "../Enums/Mode";
import { ScrimType } from "../Enums/ScrimType";

@InputType()
export class ScrimInput {
    /*
        Put your inputs here
    */
    @Field(() => Mode)
    mode: Mode;

    @Field(() => Number)
    author: number;

    @Field(() => Number)
    host?: number;

    @Field(() => ScrimType)
    type: ScrimType;

    @Field(() => Number)
    baseScrimPoints: number;
}

@InputType()
export class ScrimQuery extends ScrimInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
