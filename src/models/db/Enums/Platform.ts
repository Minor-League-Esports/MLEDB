import { Field, InputType, registerEnumType } from "type-graphql";

export enum Platform {
    PS4 = "PS4",
    XBOX = "XBOX",
    STEAM = "STEAM",
    EPIC = "EPIC",
    UNKNOWN = "UNKNOWN",
}

@InputType()
export class PlatformInput {
    @Field(() => Platform)
    platform: Platform;
}

registerEnumType(Platform, {
    name: "Platform",
});
