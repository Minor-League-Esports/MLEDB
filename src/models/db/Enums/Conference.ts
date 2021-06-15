import { Field, InputType, registerEnumType } from "type-graphql";

export enum Conference {
    BLUE = "BLUE",
    ORANGE = "ORANGE",
    /**
     * For teams such as FA, RFA, Waivers, that do not really exist
     */
    META = "META",
}

@InputType()
export class ConferenceInput {
    @Field(() => Conference)
    conference: Conference;
}

registerEnumType(Conference, {
    name: "Conference",
});
