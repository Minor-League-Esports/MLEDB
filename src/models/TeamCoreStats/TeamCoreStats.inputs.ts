import {Field, InputType} from "type-graphql";
import {SeriesReplay} from "../SeriesReplay/SeriesReplay.type";
import {Team} from "../Team/Team.type";
import {Color} from "../Enums/Color";

@InputType()
export class TeamCoreStatsInput {
    /*
        Put your inputs here
    */

    @Field(()=>Number)
    replay: number;

    @Field(()=>String)
    team: string;

    @Field(()=>Color)
    color: Color;

    @Field(()=>Number)
    goals: number;

    @Field(()=>Number)
    goals_against: number;

    @Field(()=>Number)
    possession_time: number;

    @Field(()=>Number)
    time_in_side: number;

}



@InputType()
export class TeamCoreStatsQuery extends TeamCoreStatsInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
