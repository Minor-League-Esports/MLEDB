import { Field, InputType } from "type-graphql";

@InputType()
export class TeamInput {
    /*
        Put your inputs here
    */
    @Field(() => String, { nullable: true })
    name?: string;

    @Field(() => String, { nullable: true })
    division?: string;

    @Field(() => Number, { nullable: true })
    franchiseManager?: number;

    @Field(() => Number, { nullable: true })
    generalManager?: number;

    @Field(() => Number, { nullable: true })
    doublesAssistantGeneralManager?: number;

    @Field(() => Number, { nullable: true })
    standardAssistantGeneralManager?: number;

    @Field(() => Number, { nullable: true })
    prSupport?: number;

    @Field(() => String, { nullable: true })
    callsign?: number;
}

@InputType()
export class TeamQuery extends TeamInput {}
