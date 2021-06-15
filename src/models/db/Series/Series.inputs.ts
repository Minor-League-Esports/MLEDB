import { Field, InputType } from "type-graphql";
import { League } from "../Enums/League";
import { Mode } from "../Enums/Mode";

@InputType()
export class SeriesInput {
    /*
        Put your inputs here
    */
    @Field(() => League, { nullable: true })
    league?: League;

    @Field(() => Mode, { nullable: true })
    mode?: Mode;

    @Field(() => Date, { nullable: true })
    submission_timestamp?: Date;

    @Field(() => Date, { nullable: true })
    scheduled_time?: Date;

    @Field(() => Number, { nullable: true })
    fixture?: number;

    @Field(() => Number, { nullable: true })
    scrim?: number;

    @Field(() => String, { nullable: true })
    stream_event_message_id?: string;
}

@InputType()
export class SeriesQuery extends SeriesInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
