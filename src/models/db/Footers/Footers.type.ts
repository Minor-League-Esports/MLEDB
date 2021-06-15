import { Field, ObjectType } from "type-graphql";
import { Entity, EntityData, PrimaryKey, Property } from "@mikro-orm/core";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class Footers extends BaseEntity {
    constructor(input: EntityData<Footers>) {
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
    @Field(() => Number)
    id: number;

    @Property()
    @Field(() => String)
    text: string;
}
