import {Field, InputType, registerEnumType} from "type-graphql";

export enum Conference {
    BLUE = "BLUE",
    ORANGE = "ORANGE"
}

@InputType()
class ConferenceInput {
    @Field(type => Conference)
    conference: Conference;
}

registerEnumType(Conference, {
    name: "Conference"
})