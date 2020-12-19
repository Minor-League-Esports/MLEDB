import {Field, InputType, registerEnumType} from "type-graphql";

export enum ModePreference{
    DOUBLES_ONLY,
    STANDARD_ONLY,
    BOTH
}

@InputType()
class ModePreferenceInput {
    @Field(type => ModePreference)
    modepreference: ModePreference;
}

registerEnumType(ModePreference, {
    name: "ModePreference"
})