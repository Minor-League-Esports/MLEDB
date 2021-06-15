import { Field, InputType, registerEnumType } from "type-graphql";

export enum ModePreference {
    DOUBLES_ONLY = "DOUBLES_ONLY",
    STANDARD_ONLY = "STANDARD_ONLY",
    BOTH = "BOTH",
    PREFER_2S = "PREFER_2S",
    PREFER_3S = "PREFER_3S",
}

@InputType()
export class ModePreferenceInput {
    @Field(() => ModePreference)
    modepreference: ModePreference;
}

registerEnumType(ModePreference, {
    name: "ModePreference",
});
