import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {SeriesReplayInput} from "./SeriesReplay.inputs";
import {Map} from "../Enums/Map";
import {Series} from "../Series/Series.type";
import {Team} from "../Team/Team.type";

@Entity()
@ObjectType()
export class SeriesReplay {
    constructor(input: SeriesReplayInput){
        /*
            Assign all values from your CreateSeriesReplayInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Property()
    @Field(()=>Map)
    map: Map;

    @Property()
    @Field(()=>String)
    match_guid: string;

    @Property()
    @Field(()=>Number)
    duration: number;

    @Property()
    @Field(()=>Boolean)
    overtime: boolean;

    @ManyToOne(()=>Series)
    @Field(()=>Series)
    series: Series;

    @ManyToOne(()=>Team)
    @Field(()=>Team)
    team: Team;

    @Property()
    @Field(()=>Date)
    played: Date;
}