import { Field, ObjectType } from "type-graphql";
import {
    Collection,
    Entity,
    EntityData,
    Enum,
    ManyToOne,
    OneToMany,
    PrimaryKey,
    Property,
    Unique,
} from "@mikro-orm/core";
import { SeriesReplayInput } from "./SeriesReplay.inputs";
import { Map } from "../Enums/Map";
import { Series } from "../Series/Series.type";
import { Team } from "../Team/Team.type";
import { TeamCoreStats } from "../TeamCoreStats/TeamCoreStats.type";
import { PlayerStatsCore } from "../PlayerStatsCore/PlayerStatsCore.type";
import { PlayerStats } from "../PlayerStats/PlayerStats.type";
import { Color } from "../Enums/Color";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
@Unique({ properties: ["matchGuid"] })
export class SeriesReplay extends BaseEntity {
    constructor(input?: EntityData<SeriesReplay>) {
        super();
        /*
            Assign all values from your CreateSeriesReplayInput here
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

    @Property({ nullable: true })
    @Field(() => Map)
    map: Map;

    @Property({ nullable: true })
    @Field(() => String)
    matchGuid: string;

    @Property({ nullable: true })
    @Field(() => String)
    ballchasingId: string;

    @Property()
    @Field(() => Number)
    duration: number;

    @Property({ columnType: "boolean", default: false })
    @Field(() => Boolean)
    ncp: boolean;

    @Property()
    @Field(() => Boolean)
    overtime: boolean;

    @Property({ default: 0 })
    @Field(() => Number)
    overtimeSeconds: number;

    @ManyToOne(() => Series)
    @Field(() => Series)
    series: Series;

    @ManyToOne(() => Team, { nullable: true })
    @Field(() => Team, { nullable: true })
    winningTeam?: Team | string;

    @Enum({ items: () => Color, nullable: true })
    @Field(() => Color)
    winningColor?: Color;

    @Property({ nullable: true })
    @Field(() => Date)
    played: Date;

    @OneToMany(() => TeamCoreStats, tcs => tcs.replay, {
        serializer: v => v.toJSON(),
        serializedName: "teamStatsArray",
    })
    @Field(() => [TeamCoreStats])
    teamStats = new Collection<TeamCoreStats>(this);

    teamStatsArray?: Array<TeamCoreStats>;

    @OneToMany(() => PlayerStatsCore, psc => psc.replay, {
        serializer: v => v.toJSON(),
        serializedName: "playerCoreStatsArray",
    })
    @Field(() => [PlayerStatsCore])
    playerCoreStats = new Collection<PlayerStatsCore>(this);

    playerCoreStatsArray?: Array<PlayerStatsCore>;

    @OneToMany(() => PlayerStats, ps => ps.replay, {
        serializer: v => v.toJSON(),
        serializedName: "playerExtraStatsArray",
    })
    @Field(() => [PlayerStats])
    playerExtraStats = new Collection<PlayerStats>(this);

    playerExtraStatsArray?: Array<PlayerStats>;

    @Property({ default: false })
    @Field(() => Boolean)
    isDummy: boolean;
}
