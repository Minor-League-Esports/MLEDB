import {Field, InputType, registerEnumType} from "type-graphql";

export enum ChannelType {
    // Special Cases
    // These are either abstract or hard-coded
    DIRECT_MESSAGE = 0,
    FALLBACK = 1,

    // Concrete Channel Types
    // i.e. #looking-for-game
    GENERAL = 2,
    DEBUG = 3,

    // Scrim Channel Types
    // Used for queuing / signing up / reporting
    OPEN_SCRIMS_DEFAULT = 4,
    PENDING_SCRIMS_DEFAULT = 5,
    REPORT_CARD_DEFAULT = 10,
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

    TRANSACTIONS = 6,

    MATCH_TIMES = 99
}

@InputType()
export class ChannelTypeInput {
    @Field(() => ChannelType)
    channeltype: ChannelType;
}

registerEnumType(ChannelType, {
    name: "ChannelType"
});