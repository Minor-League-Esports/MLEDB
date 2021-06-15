import { Field, ObjectType } from "type-graphql";
import { Entity, ManyToOne, OneToOne, PrimaryKey, Property } from "@mikro-orm/core";
import { PlayerStatsInput } from "./PlayerStats.inputs";
import { PlayerStatsCore } from "../PlayerStatsCore/PlayerStatsCore.type";
import { Platform } from "../Enums/Platform";
import { Player } from "../Player/Player.type";
import { SeriesReplay } from "../SeriesReplay/SeriesReplay.type";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class PlayerStats extends BaseEntity {
    constructor(input?: PlayerStatsInput) {
        super();
        /*
            Assign all values from your CreatePlayerStatsInput here
        */
        if (input) {
            Object.assign(this, input);
        }
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @ManyToOne(() => SeriesReplay)
    @Field(() => SeriesReplay)
    replay: SeriesReplay;

    @Property()
    @Field(() => Number)
    startTime: number;

    @Property()
    @Field(() => Number)
    endTime: number;

    @ManyToOne(() => Player)
    @Field(() => Player)
    player: Player;

    @Property()
    @Field(() => String)
    carName: string;

    @Property()
    @Field(() => Number)
    carId: number;

    @Property()
    @Field(() => Number)
    steeringSensitivity: number;

    @Property()
    @Field(() => Platform)
    playerPlatform: Platform;

    // Camera Columns
    @Property()
    @Field(() => Number)
    cameraFov: number;

    @Property()
    @Field(() => Number)
    cameraHeight: number;

    @Property()
    @Field(() => Number)
    cameraPitch: number;

    @Property()
    @Field(() => Number)
    cameraDistance: number;

    @Property()
    @Field(() => Number)
    cameraStiffness: number;

    @Property()
    @Field(() => Number)
    cameraSwivelSpeed: number;

    @Property()
    @Field(() => Number)
    cameraTransitionSpeed: number;

    // Core Stats
    @OneToOne(() => PlayerStatsCore)
    @Field(() => PlayerStatsCore)
    coreStats: PlayerStatsCore;

    // Boost Stats
    @Property()
    @Field(() => Number)
    boostPerMinute: number;

    @Property()
    @Field(() => Number)
    boostCollectedPerMinute: number;

    @Property()
    @Field(() => Number)
    boostAverage: number;

    @Property()
    @Field(() => Number)
    boostCollected: number;

    @Property()
    @Field(() => Number)
    boostStolen: number;

    @Property()
    @Field(() => Number)
    boostCollectedBig: number;

    @Property()
    @Field(() => Number)
    boostStolenBig: number;

    @Property()
    @Field(() => Number)
    boostCollectedSmall: number;

    @Property()
    @Field(() => Number)
    boostStolenSmall: number;

    @Property()
    @Field(() => Number)
    boostCountCollectedBig: number;

    @Property()
    @Field(() => Number)
    boostCountStolenBig: number;

    @Property()
    @Field(() => Number)
    boostCountCollectedSmall: number;

    @Property()
    @Field(() => Number)
    boostCountStolenSmall: number;

    @Property()
    @Field(() => Number)
    boostOverfill: number;

    @Property()
    @Field(() => Number)
    boostOverfillStolen: number;

    @Property()
    @Field(() => Number)
    boostWasted: number;

    @Property()
    @Field(() => Number)
    boostTimeEmpty: number;

    @Property()
    @Field(() => Number)
    boostPercentEmpty: number;

    @Property()
    @Field(() => Number)
    boostTimeFull: number;

    @Property()
    @Field(() => Number)
    boostPercentFull: number;

    @Property()
    @Field(() => Number)
    boostTime0To25: number;

    @Property()
    @Field(() => Number)
    boostTime25To50: number;

    @Property()
    @Field(() => Number)
    boostTime50To75: number;

    @Property()
    @Field(() => Number)
    boostTime75To100: number;

    @Property()
    @Field(() => Number)
    boostPercent0To25: number;

    @Property()
    @Field(() => Number)
    boostPercent25To50: number;

    @Property()
    @Field(() => Number)
    boostPercent50To75: number;

    @Property()
    @Field(() => Number)
    boostPercent75To100: number;

    // Movement Stats
    @Property()
    @Field(() => Number)
    avgDistanceToBall: number;

    @Property()
    @Field(() => Number)
    avgDistanceToBallPossession: number;

    @Property()
    @Field(() => Number)
    avgDistanceToBallNoPossession: number;

    @Property()
    @Field(() => Number)
    avgDistanceToMates: number;

    @Property()
    @Field(() => Number)
    timeDefensiveThird: number;

    @Property()
    @Field(() => Number)
    timeNeutralThird: number;

    @Property()
    @Field(() => Number)
    timeOffensiveThird: number;

    @Property()
    @Field(() => Number)
    timeDefensiveHalf: number;

    @Property()
    @Field(() => Number)
    timeOffensiveHalf: number;

    @Property()
    @Field(() => Number)
    timeBehindBall: number;

    @Property()
    @Field(() => Number)
    timeInfrontBall: number;

    @Property()
    @Field(() => Number)
    timeMostBack: number;

    @Property()
    @Field(() => Number)
    timeMostForward: number;

    @Property()
    @Field(() => Number)
    goalsAgainstWhileLastDefender: number;

    @Property()
    @Field(() => Number)
    timeClosestToBall: number;

    @Property()
    @Field(() => Number)
    timeFarthestFromBall: number;

    @Property()
    @Field(() => Number)
    percentDefensiveThird: number;

    @Property()
    @Field(() => Number)
    percentOffensiveThird: number;

    @Property()
    @Field(() => Number)
    percentNeutralThird: number;

    @Property()
    @Field(() => Number)
    percentDefensiveHalf: number;

    @Property()
    @Field(() => Number)
    percentOffensiveHalf: number;

    @Property()
    @Field(() => Number)
    percentBehindBall: number;

    @Property()
    @Field(() => Number)
    percentInfrontBall: number;

    @Property()
    @Field(() => Number)
    percentMostBack: number;

    @Property()
    @Field(() => Number)
    percentMostForward: number;

    @Property()
    @Field(() => Number)
    percentClosestToBall: number;

    @Property()
    @Field(() => Number)
    percentFarthestFromBall: number;

    // Demo Stats
    @Property()
    @Field(() => Number)
    demosInflicted: number;

    @Property()
    @Field(() => Number)
    demosTaken: number;

    //movement stats
    @Property()
    @Field(() => Number)
    avg_speed: number;

    @Property()
    @Field(() => Number)
    total_distance: number;

    @Property()
    @Field(() => Number)
    time_supersonic_speed: number;

    @Property()
    @Field(() => Number)
    time_boost_speed: number;

    @Property()
    @Field(() => Number)
    time_slow_speed: number;

    @Property()
    @Field(() => Number)
    time_ground: number;

    @Property()
    @Field(() => Number)
    time_low_air: number;

    @Property()
    @Field(() => Number)
    time_high_air: number;

    @Property()
    @Field(() => Number)
    time_powerslide: number;

    @Property()
    @Field(() => Number)
    count_powerslide: number;

    @Property()
    @Field(() => Number)
    avg_powerslide_duration: number;

    @Property()
    @Field(() => Number)
    avg_speed_percentage: number;

    @Property()
    @Field(() => Number)
    percent_slow_speed: number;

    @Property()
    @Field(() => Number)
    percent_boost_speed: number;

    @Property()
    @Field(() => Number)
    percent_supersonic_speed: number;

    @Property()
    @Field(() => Number)
    percent_ground: number;

    @Property()
    @Field(() => Number)
    percent_low_air: number;

    @Property()
    @Field(() => Number)
    percent_high_air: number;
}
