---
to: src/models/db/<%= Name %>/<%= Name %>.type.ts
---
import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {<%= Name %>Input} from "./<%= Name %>.inputs";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";
<%
    if(locals.keyType){
        keyType = locals.keyType
    } else {
        keyType = "Number"
    }

    if(locals.keyName){
        keyName = locals.keyName
    } else {
        keyName = "id"
    }
%>
@Entity()
@ObjectType()
export class <%= Name %> extends BaseEntity {
    constructor(input: <%= Name %>Input){
    super();
        /*
            Assign all values from your Create<%= Name %>Input here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=><%= h.capitalize(keyType) %>)
    <%= keyName %>: <%= h.changeCase.lower(keyType) %>;
}