import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {FootersInput} from "./Footers.inputs";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class Footers extends BaseEntity {
    constructor(input: FootersInput){
        super();
        /*
            Assign all values from your CreateFootersInput here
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
    @Field(()=> String)
    footer: string;
}