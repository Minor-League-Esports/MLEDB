import { Field, InputType, registerEnumType } from "type-graphql";

export enum ConfigKey {
    SCRIMS_ENABLED = "SCRIMS_ENABLED",
    SCRIM_POINTS_MULTIPLIER = "SCRIM_POINTS_MULTIPLIER",
}

export const ConfigKeyDocs: { [key in ConfigKey]: string } = {
    [ConfigKey.SCRIMS_ENABLED]:
        "Whether or not players are able to start new scrim queues using the !q command. This value should be either `true` or `false`.",
    [ConfigKey.SCRIM_POINTS_MULTIPLIER]:
        "A multiplier to be applied to all scrim points gained by any player when a scrim is completed. This value should be a `Number`.",
};

@InputType()
export class ConfigKeyInput {
    @Field(() => ConfigKey)
    ConfigKey: ConfigKey;
}

registerEnumType(ConfigKey, {
    name: "ConfigKey",
});
