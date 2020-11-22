import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {TeamToCaptainInput} from "./TeamToCaptain.inputs";

@Entity()
@ObjectType()
export class TeamToCaptain {
    constructor(input: TeamToCaptainInput){
        /*
            Assign all values from your CreateTeamToCaptainInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;
}