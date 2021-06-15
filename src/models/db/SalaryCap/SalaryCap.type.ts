import { Field, ObjectType } from "type-graphql";
import { Entity, PrimaryKey, Property, Unique } from "@mikro-orm/core";
import { SalaryCapInput } from "./SalaryCap.inputs";
import { League } from "../Enums/League";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
@Unique({ properties: ["league"] })
export class SalaryCap extends BaseEntity {
    constructor(input: SalaryCapInput) {
        super();
        /*
            Assign all values from your CreateSalaryCapInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @Property()
    @Field(() => League)
    league: League;

    @Property()
    @Field(() => Number)
    maxSalary: number;

    @PrimaryKey()
    @Field(() => Number)
    id: number;
}
