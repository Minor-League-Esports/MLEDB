import { Field, InputType, registerEnumType } from "type-graphql";

export enum EventFormat {
    FRIENDLY = "FRIENDLY",
    COMPETITIVE = "COMPETITIVE",
    TOURNAMENT = "TOURNAMENT",
}

@InputType()
export class EventFormatInput {
    @Field(() => EventFormat)
    eventformat: EventFormat;
}

registerEnumType(EventFormat, {
    name: "EventFormat",
});
