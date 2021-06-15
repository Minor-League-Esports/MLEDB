import { Field, ObjectType } from "type-graphql";
import { Entity, EntityData, Enum, PrimaryKey, Property, Unique } from "@mikro-orm/core";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { ConfigKey } from "../../Enums/db/ConfigKey";

@Entity()
@ObjectType()
@Unique({ properties: ["key"] })
export class Config extends BaseEntity {
    constructor(input: EntityData<Config>) {
        super();
        Object.assign(this, input);
    }

    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Property()
    @Enum(() => ConfigKey)
    key: ConfigKey;

    @Property()
    @Field(() => String)
    value: string;
}
