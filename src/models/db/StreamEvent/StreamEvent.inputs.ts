import { Field, InputType } from "type-graphql";
import { StreamType } from "../Enums/StreamType";

@InputType()
export class StreamEventInput {
    /*
        Put your inputs here
    */
    @Field(() => String, { nullable: true })
    channel: string;

    @Field(() => Number, { nullable: true })
    series: number;

    @Field(() => Date, { nullable: true })
    event_time: Date;

    @Field(() => String, { nullable: true })
    description: string;

    @Field(() => StreamType, { nullable: true })
    format: StreamType;

    @Field(() => String, { nullable: true })
    discordId?: string;
}

@InputType()
export class StreamEventQuery extends StreamEventInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
