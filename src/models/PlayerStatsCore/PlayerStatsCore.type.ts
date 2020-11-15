import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {PlayerStatsCoreInput} from "./PlayerStatsCore.inputs";
import {SeriesReplay} from "../SeriesReplay/SeriesReplay.type";
import {Player} from "../Player/Player.type";

@Entity()
@ObjectType()
export class PlayerStatsCore {
    constructor(input: PlayerStatsCoreInput) {
        /*
            Assign all values from your CreatePlayerStatsCoreInput here
        */
        Object.assign(this, input);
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

    // Sadly must be nullable because the player may not be in the directory as of creation
    @ManyToOne(() => Player, {nullable: true})
    @Field(() => Player, {nullable: true})
    player: Player;

    @Property()
    @Field(() => Number)
    score: number;

    @Property()
    @Field(() => Number)
    shots: number;

    @Property()
    @Field(() => Number)
    goals: number;

    @Property()
    @Field(() => Number)
    saves: number;

    @Property()
    @Field(() => Number)
    assists: number;

    @Property()
    @Field(() => Boolean)
    mvp: boolean;

    @Field(() => Number)
    mvpr: number;

}