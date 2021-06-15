import { Field, InputType } from "type-graphql";
import { Platform } from "../Enums/Platform";

@InputType()
export class PlayerAccountInput {
    /*
        Put your inputs here
    */
    @Field(() => String, { nullable: true })
    tracker: string;

    @Field(() => Platform, { nullable: true })
    platform: Platform;

    @Field(() => Number, { nullable: true })
    player: number;

    @Field(() => Number, { nullable: true })
    platformId?: string;
}

@InputType()
export class PlayerAccountQuery extends PlayerAccountInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
