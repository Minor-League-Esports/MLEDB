import { Field, InputType } from "type-graphql";

@InputType()
export class EligibilityDataInput {
    /*
        Put your inputs here
    */

    @Field(() => Number, { nullable: true })
    player?: number;

    @Field(() => Number, { nullable: true })
    scrim?: number;

    @Field(() => Number, { nullable: true })
    scrimPoints?: number;
}

@InputType()
export class EligibilityDataQuery extends EligibilityDataInput {
    @Field(() => Number, { nullable: true })
    id?: number;
}
