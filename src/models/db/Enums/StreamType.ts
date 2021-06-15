import { Field, InputType, registerEnumType } from "type-graphql";

export enum StreamType {
    COMPETITIVE = "COMPETITIVE",
    FRIENDLY = "FRIENDLY",
    TOURNAMENT = "TOURNAMENT",
}

@InputType()
export class StreamTypeInput {
    @Field(() => StreamType)
    streamtype: StreamType;
}

registerEnumType(StreamType, {
    name: "StreamType",
});
