import {Field, InputType} from "type-graphql";

@InputType()
export class EligibilityDataInput {
    /*
        Put your inputs here
    */

    @Field(() => Number)
    player: number;

    @Field(() => Number)
    scrim: number;

    @Field(() => Number)
    scrimPoints: number;
}



@InputType()
export class EligibilityDataQuery extends EligibilityDataInput {
    @Field(()=>Number, {nullable: true})
    id: number

    @Field(() => Number)
    player: number;

    @Field(() => Number)
    scrim: number;

    @Field(() => Number)
    scrimPoints: number;
}
