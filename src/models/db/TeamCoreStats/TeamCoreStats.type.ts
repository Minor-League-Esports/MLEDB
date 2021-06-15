import { Field, ObjectType } from "type-graphql";
import { Entity, ManyToOne, PrimaryKey, Property } from "@mikro-orm/core";
import { TeamCoreStatsInput } from "./TeamCoreStats.inputs";
import { SeriesReplay } from "../SeriesReplay/SeriesReplay.type";
import { Team } from "../Team/Team.type";
import { Color } from "../Enums/Color";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class TeamCoreStats extends BaseEntity {
    constructor(input?: TeamCoreStatsInput) {
        super();
        /*
            Assign all values from your CreateTeamCoreStatsInput here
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

    @ManyToOne(() => Team, { nullable: true })
    @Field(() => Team, { nullable: true })
    team?: Team;

    @Property({ nullable: true })
    @Field(() => Color, { nullable: true })
    color: Color;

    @Property({ nullable: true })
    @Field(() => Number, { nullable: true })
    goals: number;

    @Property({ nullable: true })
    @Field(() => Number, { nullable: true })
    goals_against: number;

    @Property({ nullable: true })
    @Field(() => Number, { nullable: true })
    possession_time: number;

    @Property({ nullable: true })
    @Field(() => Number, { nullable: true })
    time_in_side: number;
}
