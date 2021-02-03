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
    TRANSACTIONS = 6,
}

@InputType()
export class ChannelTypeInput {
    @Field(() => ChannelType)
    channeltype: ChannelType;
}

registerEnumType(ChannelType, {
    name: "ChannelType"
});