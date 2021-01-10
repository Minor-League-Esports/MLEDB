import {Field, InputType, registerEnumType} from "type-graphql";

export enum ModePreference{
    DOUBLES_ONLY,
    STANDARD_ONLY,
    BOTH
}

@InputType()
export class ModePreferenceInput {
    @Field(() => ModePreference)
    modepreference: ModePreference;
}

registerEnumType(ModePreference, {
    name: "ModePreference"
});