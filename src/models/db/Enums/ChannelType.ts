import {Field, InputType, registerEnumType} from "type-graphql";

/**
 * These are out of order because enums are weird and some channels are recycled.
 */
export enum ChannelType{
    // Special Cases
    // These are either abstract or hard-coded
    DIRECT_MESSAGE = 0,
    FALLBACK = 1,

    // Concrete Channel Types
    // i.e. #looking-for-game
    GENERAL = 2,
    DEBUG = 3,
    TRANSACTIONS = 6,

    // Scrim Channel Types
    // Used for queuing / signing up / reporting
    OPEN_SCRIMS_DEFAULT = 4,
    OPEN_SCRIMS_FOUNDATION = 7,
    PENDING_SCRIMS_FOUNDATION = 5,
    OPEN_SCRIMS_ACADEMY = 8,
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