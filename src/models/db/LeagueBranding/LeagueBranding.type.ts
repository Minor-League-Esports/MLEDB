import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {LeagueBrandingInput} from "./LeagueBranding.inputs";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";
import {League} from "../Enums/League";

@Entity()
@ObjectType()
export class LeagueBranding extends BaseEntity {
    constructor(input: LeagueBrandingInput){
        super();
        /*
            Assign all values from your CreateLeagueBrandingInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Property()
    @Field(()=> League)
    league: League

    //Formatted as a hex value with #
    //Example: ##C2C2C2
    @Property()
    @Field(()=> String)
    color: string;

    @Property()
    @Field(()=> String)
    badgeIMGLink: string;

}