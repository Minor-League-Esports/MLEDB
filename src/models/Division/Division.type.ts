import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, OneToMany, PrimaryKey, Property} from "@mikro-orm/core";
import {DivisionInput} from "./Division.inputs";
import {Conference} from "../Enums/Conference";
import {Team} from "../Team/Team.type";

@Entity()
@ObjectType()
export class Division {
    constructor(input: DivisionInput) {
        /*
            Assign all values from your CreateDivisionInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => String)
    name: string;

    @Property()
    @Field(() => Conference)
    conference: Conference;

    @OneToMany(() => Team, team => team.division)
    @Field(() => [Team])
    teams = new Collection<Team>(this);
}