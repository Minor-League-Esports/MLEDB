import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, OneToOne, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {TeamToCaptainInput} from "./TeamToCaptain.inputs";
import {Player} from "../Player/Player.type";
import {Team} from "../Team/Team.type";
import {League} from "../Enums/League";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
@Unique({properties: ["team", "league"]})
export class TeamToCaptain extends BaseEntity{
    constructor(input: TeamToCaptainInput) {
        super();
        /*
            Assign all values from your CreateTeamToCaptainInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Field(() => Player, {nullable: true})
    @OneToOne({entity: () => Player, nullable: true})
    player?: Player | undefined;


    @Field(() => Team)
    @ManyToOne(() => Team)
    team: Team;

    @Field(()=>League, {defaultValue: League.UNKNOWN})
    @Property({default: League.UNKNOWN})
    league: League;
}