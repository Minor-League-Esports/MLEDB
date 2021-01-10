import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property} from "@mikro-orm/core";
import {SeriesReplayInput} from "./SeriesReplay.inputs";
import {Map} from "../Enums/Map";
import {Series} from "../Series/Series.type";
import {Team} from "../Team/Team.type";
import {TeamCoreStats} from "../TeamCoreStats/TeamCoreStats.type";
import {PlayerStatsCore} from "../PlayerStatsCore/PlayerStatsCore.type";
import {PlayerStats} from "../PlayerStats/PlayerStats.type";

@Entity()
@ObjectType()
export class SeriesReplay {
    constructor(input: SeriesReplayInput) {
        /*
            Assign all values from your CreateSeriesReplayInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Property({nullable: true})
    @Field(() => Map)
    map: Map;

    @Property({nullable: true})
    @Field(() => String)
    matchGuid: string;

    @Property({nullable: true})
    @Field(() => String)
    ballchasingId: string;

    @Property()
    @Field(() => Number)
    duration: number;

    @Property({columnType: "boolean", default: false})
    @Field(() => Boolean)
    ncp: boolean;

    @Property()
    @Field(() => Boolean)
    overtime: boolean;

    @Property({default: 0})
    @Field(() => Number)
    overtimeSeconds: number;

    @ManyToOne(() => Series)
    @Field(() => Series)
    series: Series;

    @ManyToOne(() => Team)
    @Field(() => Team)
    winner: Team;

    @Property({nullable: true})
    @Field(() => Date)
    played: Date;

    @OneToMany(() => TeamCoreStats, tcs => tcs.replay)
    @Field(() => [TeamCoreStats])
    teamStats = new Collection<TeamCoreStats>(this);

    @OneToMany(() => PlayerStatsCore, psc => psc.replay)
    @Field(() => [PlayerStatsCore])
    playerCoreStats = new Collection<PlayerStatsCore>(this);

    @OneToMany(() => PlayerStats, ps => ps.replay)
    @Field(() => [PlayerStats])
    playerExtraStats = new Collection<PlayerStats>(this);
}