import {Field, InputType, registerEnumType} from "type-graphql";

export enum ConfigKey {
    SCRIMS_ENABLED = "SCRIMS_ENABLED",
    SCRIM_POINTS_MULTIPLIER = "SCRIM_POINTS_MULTIPLIER"
}

@InputType()
export class ConfigKeyInput {
    @Field(() => ConfigKey)
    ConfigKey: ConfigKey;
}

registerEnumType(ConfigKey, {
    name: "ConfigKey"
});