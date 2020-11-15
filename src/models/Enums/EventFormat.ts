import {Field, InputType, registerEnumType} from "type-graphql";

export enum EventFormat {
    FRIENDLY = "FRIENDLY",
    COMPETITIVE = "COMPETITIVE",
    TOURNAMENT = "TOURNAMENT"
}

@InputType()
class EventFormatInput {
    @Field(type => EventFormat)
    eventformat: EventFormat;
}

registerEnumType(EventFormat, {
    name: "EventFormat"
})