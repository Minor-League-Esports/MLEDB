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

    // Scrim Channel Types
    // Used for queuing / signing up / reporting
    OPEN_SCRIMS_DEFAULT,
    OPEN_SCRIMS_FOUNDATION,
    PENDING_SCRIMS_FOUNDATION,
    OPEN_SCRIMS_ACADEMY,
    PENDING_SCRIMS_ACADEMY,
    OPEN_SCRIMS_CHAMPION,
    PENDING_SCRIMS_CHAMPION,
    OPEN_SCRIMS_MASTER,
    PENDING_SCRIMS_MASTER,
    OPEN_SCRIMS_PREMIER,
    PENDING_SCRIMS_PREMIER,
}

@InputType()
export class ChannelTypeInput {
    @Field(() => ChannelType)
    channeltype: ChannelType;
}

registerEnumType(ChannelType, {
    name: "ChannelType"
});