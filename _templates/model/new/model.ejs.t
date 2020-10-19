---
to: src/models/<%= Name %>/<%= Name %>.type.ts
---
import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {<%= Name %>Input} from "./<%= Name %>.inputs";

@Entity()
@ObjectType()
export class <%= Name %> {
    constructor(input: <%= Name %>Input){
        /*
            Assign all values from your Create<%= Name %>Input here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;
}