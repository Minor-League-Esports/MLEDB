import { Field, InputType } from "type-graphql";

@InputType()
export class SeasonInput {
    /*
        Put your inputs here
    */

    @Field(() => Date, { nullable: true })
    startDate: Date;

    @Field(() => Date, { nullable: true })
    endDate: Date;

    @Field(() => Boolean, { nullable: true })
    rosterLocked: boolean;
}

@InputType()
export class SeasonQuery extends SeasonInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
