import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {TeamCoreStatsInput} from "./TeamCoreStats.inputs";
import {SeriesReplay} from "../SeriesReplay/SeriesReplay.type";
import {Team} from "../Team/Team.type";
import {Color} from "../Enums/Color";

@Entity()
@ObjectType()
export class TeamCoreStats {
    constructor(input: TeamCoreStatsInput){
        /*
            Assign all values from your CreateTeamCoreStatsInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @ManyToOne(()=>SeriesReplay)
    @Field(()=>SeriesReplay)
    replay: SeriesReplay;

    @ManyToOne(()=>Team)
    @Field(()=>Team)
    team: Team;

    @Property()
    @Field(()=>Color)
    color: Color;

    @Property()
    @Field(()=>Number)
    goals: number;

    @Property()
    @Field(()=>Number)
    goals_against: number;

    @Property()
    @Field(()=>Number)
    possession_time: number;

    @Property()
    @Field(()=>Number)
    time_in_side: number;
}