import {Field, InputType} from "type-graphql";
import {ManyToOne, Property} from "@mikro-orm/core";
import {SeriesReplay} from "../SeriesReplay/SeriesReplay.type";
import {Player} from "../Player/Player.type";

@InputType()
export class PlayerStatsCoreInput {
    /*
        Put your inputs here
    */
    @Field(() => Number)
    replay: number;

    @Field(()=>Number)
    player: number;

    @Field(()=>Number)
    score: number;

    @Field(()=>Number)
    shots: number;

    @Field(()=>Number)
    goals: number;

    @Field(()=>Number)
    saves: number;

    @Field(()=>Number)
    assists: number;

    @Field(()=>Boolean)
    mvp: boolean;
}



@InputType()
export class PlayerStatsCoreQuery extends PlayerStatsCoreInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
