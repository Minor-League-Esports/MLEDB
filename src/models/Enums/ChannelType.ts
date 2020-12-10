import {Field, InputType, registerEnumType} from "type-graphql";

export enum ChannelType{
    // Special Cases
    // These are either abstract or hard-coded
    DIRECT_MESSAGE,
    FALLBACK,
    // Concrete Channel Types
    // i.e. #looking-for-game
    GENERAL,
    DEBUG,
}

@InputType()
class ChannelTypeInput {
    @Field(type => ChannelType)
    channeltype: ChannelType;
}

registerEnumType(ChannelType, {
    name: "ChannelType"
})