import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, ManyToOne, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {PlayerInput} from "./Player.inputs";
import {Team} from "../Team/Team.type";
import {League} from "../Enums/League";

@Entity()
@ObjectType()
export class Player {
    constructor(input: PlayerInput){
        /*
            Assign all values from your CreatePlayerInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Field(()=>String)
    @Unique()
    @Property()
    name: string;

    @Field(()=>Number)
    @Property({default: "-1", defaultRaw: "-1"})
    salary: number;

    @Field(()=>Team)
    @ManyToOne(()=>Team, {default: "FA"})
    team: Team

    @Field(()=>League)
    @Property({default:League.UNKNOWN})
    league: League
}