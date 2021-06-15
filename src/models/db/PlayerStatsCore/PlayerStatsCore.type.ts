import { Field, ObjectType } from "type-graphql";
import { Entity, Enum, ManyToOne, PrimaryKey, Property } from "@mikro-orm/core";
import { PlayerStatsCoreInput } from "./PlayerStatsCore.inputs";
import { SeriesReplay } from "../SeriesReplay/SeriesReplay.type";
import { Player } from "../Player/Player.type";
import { Color } from "../Enums/Color";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class PlayerStatsCore extends BaseEntity {
    constructor(input?: PlayerStatsCoreInput) {
        super();
        /*
            Assign all values from your CreatePlayerStatsCoreInput here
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

    @Enum(() => Color)
    @Field(() => Color)
    color: Color;

    // Sadly must be nullable because the player may not be in the directory as of creation
    @ManyToOne(() => Player, { nullable: true })
    @Field(() => Player, { nullable: true })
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

    @Property({ columnType: "real" })
    @Field(() => Number)
    mvpr: number;
}
