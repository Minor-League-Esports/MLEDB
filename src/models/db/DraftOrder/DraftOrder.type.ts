import { Field, ObjectType } from "type-graphql";
import { Entity, EntityData, Enum, ManyToOne, PrimaryKey, Property, Unique } from "@mikro-orm/core";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { Season } from "../Season/Season.type";
import { Team } from "../Team/Team.type";
import { League } from "../Enums/League";

@Entity()
@ObjectType()
@Unique({ properties: ["season", "league", "round", "pick"] })
export class DraftOrder extends BaseEntity {
    constructor(input: EntityData<DraftOrder>) {
        super();
        /*
            Assign all values from your CreateDraftOrderInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @ManyToOne()
    @Field(() => Season)
    season: Season;

    @ManyToOne()
    @Field(() => Team)
    originalTeam: Team;

    @ManyToOne()
    @Field(() => Team)
    team: Team;

    @Enum(() => League)
    @Field(() => League)
    league: League;

    @Property()
    @Field(() => Number)
    round: number;

    @Property()
    @Field(() => Number)
    pick: number;
}
