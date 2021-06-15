import { Field, InputType } from "type-graphql";

@InputType()
export class FixtureInput {
    /*
        Put your inputs here
    */
    @Field(() => String, { nullable: true })
    home?: string;

    @Field(() => String, { nullable: true })
    away?: string;

    @Field(() => Number, { nullable: true })
    match?: number;

    channelId?: string;
}

@InputType()
export class FixtureQuery extends FixtureInput {
    @Field(() => Number, { nullable: true })
    id?: number;
}
