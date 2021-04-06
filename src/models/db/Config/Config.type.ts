import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {ConfigInput} from "./Config.inputs";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
@Unique({ properties: ["key"] })
export class Config extends BaseEntity {
    constructor(input: ConfigInput) {
        super();
        Object.assign(this, input);
    }

    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Property()
    @Field(() => String)
    key: string;

    @Property()
    @Field(() => String)
    value: string;
    
}