import {Field, ObjectType} from "type-graphql";
import {Entity, OneToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {TeamToCaptainInput} from "./TeamToCaptain.inputs";
import {Player} from "../Player/Player.type";
import {Team} from "../Team/Team.type";
import {League} from "../Enums/League";

@Entity()
@ObjectType()
export class TeamToCaptain {
    constructor(input: TeamToCaptainInput) {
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
    @OneToOne(() => Player)
    player: Player;

    @Field(() => Team)
    @OneToOne(() => Team)
    team: Team;

    @Field(()=>League, {defaultValue: League.UNKNOWN})
    @Property({default: League.UNKNOWN})
    league: League;
}