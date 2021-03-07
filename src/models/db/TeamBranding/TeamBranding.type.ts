import {Field, ObjectType} from "type-graphql";
import {Entity, OneToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {TeamBrandingInput} from "./TeamBranding.inputs";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";
import {Team} from "../Team/Team.type";

@Entity()
@ObjectType()
export class TeamBranding extends BaseEntity {
    constructor(input: TeamBrandingInput){
        super();
        /*
            Assign all values from your CreateTeamBrandingInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @OneToOne()
    @Field(()=> Team)
    team: Team;

    @Property()
    @Field(()=> String)
    primaryColor: string;

    @Property()
    @Field(()=> String)
    secondaryColor: string;

    @Property()
    @Field(()=> String)
    logo: string;
}