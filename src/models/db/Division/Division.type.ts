import { Field, ObjectType } from "type-graphql";
import { Collection, Entity, Enum, OneToMany, PrimaryKey } from "@mikro-orm/core";
import { DivisionInput } from "./Division.inputs";
import { Conference } from "../Enums/Conference";
import { Team } from "../Team/Team.type";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class Division extends BaseEntity {
    constructor(input: DivisionInput) {
        super();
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

    @Enum(() => Conference)
    @Field(() => Conference)
    conference: Conference;

    @OneToMany(() => Team, team => team.division)
    @Field(() => [Team])
    teams = new Collection<Team>(this);
}
