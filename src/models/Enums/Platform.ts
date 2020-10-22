import {Field, InputType, registerEnumType} from "type-graphql";

export enum Platform{
    PS4 = "PS4",
    XBOX = "XBOX",
    STEAM = "STEAM",
    UNKNOWN = "UNKNOWN"
}

@InputType()
class PlatformInput {
    @Field(type => Platform)
    platform: Platform;
}

registerEnumType(Platform, {
    name: "Platform"
})