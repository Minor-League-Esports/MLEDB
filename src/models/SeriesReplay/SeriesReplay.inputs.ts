import {Field, InputType} from "type-graphql";
import {Map} from "../Enums/Map";
import {Series} from "../Series/Series.type";
import {Team} from "../Team/Team.type";

@InputType()
export class SeriesReplayInput {
    /*
        Put your inputs here
    */
    @Field(()=>Map)
    map: Map;

    @Field(()=>String)
    match_guid: string;

    @Field(()=>Number)
    duration: number;

    @Field(()=>Boolean)
    overtime: boolean;

    @Field(()=>Number)
    series: number;

    @Field(()=>String)
    team: string;

    @Field(()=>Date)
    played: Date;

}



@InputType()
export class SeriesReplayQuery extends SeriesReplayInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
