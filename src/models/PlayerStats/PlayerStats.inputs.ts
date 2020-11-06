import {Field, InputType} from "type-graphql";
import {SeriesReplay} from "../SeriesReplay/SeriesReplay.type";
import {Player} from "../Player/Player.type";
import {Platform} from "../Enums/Platform";
import {PlayerStatsCore} from "../PlayerStatsCore/PlayerStatsCore.type";

@InputType()
export class PlayerStatsInput {
    /*
        Put your inputs here
    */
    @Field(()=>Number)
    replay: number;

    @Field(()=>Number)
    startTime: number;

    @Field(()=>Number)
    endTime: number;

    @Field(()=>Number)
    player: number;

    @Field(()=>String)
    carName: string;

    @Field(()=>Number)
    carId: number;

    @Field(()=>Number)
    steeringSensitivity: number;

    @Field(()=>String)
    playerId: string;

    @Field(()=>Platform)
    playerPlatform: Platform;

    // Camera Columns
    @Field(()=>Number)
    cameraFov: number;

    @Field(()=>Number)
    cameraHeight: number;

    @Field(()=>Number)
    cameraPitch: number;

    @Field(()=>Number)
    cameraDistance: number;

    @Field(()=>Number)
    cameraStiffness: number;

    @Field(()=>Number)
    cameraSwivelSpeed: number;

    @Field(()=>Number)
    cameraTransitionSpeed: number;

    // Core Stats
    @Field(()=>Number)
    coreStatsId: number;

    // Boost Stats
    @Field(()=>Number)
    boostPerMinute: number;

    @Field(()=>Number)
    boostCollectedPerMinute: number;

    @Field(()=>Number)
    boostAverage: number;

    @Field(()=>Number)
    boostCollected: number;

    @Field(()=>Number)
    boostStolen: number;

    @Field(()=>Number)
    boostCollectedBig: number;

    @Field(()=>Number)
    boostStolenBig: number;

    @Field(()=>Number)
    boostCollectedSmall: number;

    @Field(()=>Number)
    boostStolenSmall: number;

    @Field(()=>Number)
    boostCountCollectedBig: number;

    @Field(()=>Number)
    boostCountStolenBig: number;

    @Field(()=>Number)
    boostCountCollectedSmall: number;

    @Field(()=>Number)
    boostCountStolenSmall: number;

    @Field(()=>Number)
    boostOverfill: number;

    @Field(()=>Number)
    boostOverfillStolen: number;

    @Field(()=>Number)
    boostWasted: number;

    @Field(()=>Number)
    boostTimeEmpty: number;

    @Field(()=>Number)
    boostPercentEmpty: number;

    @Field(()=>Number)
    boostTimeFull: number;

    @Field(()=>Number)
    boostPercentFull: number;

    @Field(()=>Number)
    boostTime0To25: number;

    @Field(()=>Number)
    boostTime25To50: number;

    @Field(()=>Number)
    boostTime50To75: number;

    @Field(()=>Number)
    boostTime75To100: number;

    @Field(()=>Number)
    boostPercent0To25: number;

    @Field(()=>Number)
    boostPercent25To50: number;

    @Field(()=>Number)
    boostPercent50To75: number;

    @Field(()=>Number)
    boostPercent75To100: number;

    // Movement Stats
    @Field(()=>Number)
    avgDistanceToBall: number;

    @Field(()=>Number)
    avgDistanceToBallPossession: number;

    @Field(()=>Number)
    avgDistanceToBallNoPossession: number;

    @Field(()=>Number)
    avgDistanceToMates: number;

    @Field(()=>Number)
    timeDefensiveThird: number;

    @Field(()=>Number)
    timeNeutralThird: number;

    @Field(()=>Number)
    timeOffensiveThird: number;

    @Field(()=>Number)
    timeDefensiveHalf: number;

    @Field(()=>Number)
    timeOffensiveHalf: number;

    @Field(()=>Number)
    timeBehindBall: number;

    @Field(()=>Number)
    timeInfrontBall: number;

    @Field(()=>Number)
    timeMostBack: number;

    @Field(()=>Number)
    timeMostForward: number;

    @Field(()=>Number)
    goalsAgainstWhileLastDefender: number;

    @Field(()=>Number)
    timeClosestToBall: number;

    @Field(()=>Number)
    timeFarthestFromBall: number;

    @Field(()=>Number)
    percentDefensiveThird: number;

    @Field(()=>Number)
    percentOffensiveThird: number;

    @Field(()=>Number)
    percentNeutralThird: number;

    @Field(()=>Number)
    percentDefensiveHalf: number;

    @Field(()=>Number)
    percentOffensiveHalf: number;

    @Field(()=>Number)
    percentBehindBall: number;

    @Field(()=>Number)
    percentInfrontBall: number;

    @Field(()=>Number)
    percentMostBack: number;

    @Field(()=>Number)
    percentMostForward: number;

    @Field(()=>Number)
    percentClosestToBall: number;

    @Field(()=>Number)
    percentFarthestFromBall: number;

    // Demo Stats
    @Field(()=>Number)
    demosInflicted: number;

    @Field(()=>Number)
    demosTaken: number;

}



@InputType()
export class PlayerStatsQuery extends PlayerStatsInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
