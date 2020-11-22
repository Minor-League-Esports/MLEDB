import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, PrimaryKey} from "@mikro-orm/core";
import {TeamToCaptainInput} from "./TeamToCaptain.inputs";
import {Player} from "../Player/Player.type";
import {Team} from "../Team/Team.type";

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

    @Field(() => Player)
    @ManyToOne(() => Player)
    player: Player;

    @Field(() => Team)
    @ManyToOne(() => Team)
    team: Team;
}