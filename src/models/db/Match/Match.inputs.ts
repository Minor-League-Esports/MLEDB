import { Field, InputType } from "type-graphql";

@InputType()
export class MatchInput {
    /*
        Put your inputs here
    */

    @Field(() => Date, { nullable: true })
    from: Date;

    @Field(() => Date, { nullable: true })
    to: Date;

    @Field(() => Boolean, { nullable: true })
    isDoubleHeader: boolean;

    @Field(() => Number, { nullable: true })
    season: number;

    @Field(() => Number, { nullable: true })
    matchNumber: number;
}

@InputType()
export class MatchQuery extends MatchInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
