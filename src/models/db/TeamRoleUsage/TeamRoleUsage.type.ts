import { Field, ObjectType } from "type-graphql";
import { Entity, EntityData, Enum, ManyToOne, PrimaryKey } from "@mikro-orm/core";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { Team } from "../Team/Team.type";
import { League } from "../Enums/League";
import { Series } from "../Series/Series.type";
import { Role } from "../Enums/Role";

@Entity()
@ObjectType()
export class TeamRoleUsage extends BaseEntity {
    constructor(input: EntityData<TeamRoleUsage>) {
        super();
        /*
            Assign all values from your CreateTeamRoleUsageInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Field(() => Team)
    @ManyToOne(() => Team)
    team: Team;

    @Field(() => League)
    @Enum(() => League)
    league: League;

    @Field(() => Series)
    @ManyToOne(() => Series)
    series: Series;

    @Field(() => Role)
    @Enum(() => Role)
    role: Role;
}
