import {Field, InputType, registerEnumType} from "type-graphql";

export enum StreamType {
    COMPETITIVE = "COMPETITIVE",
    FRIENDLY = "FRIENDLY",
    TOURNAMENT = "TOURNAMENT",
}

@InputType()
class StreamTypeInput {
    @Field(type => StreamType)
    streamtype: StreamType;
}

registerEnumType(StreamType, {
    name: "StreamType"
})