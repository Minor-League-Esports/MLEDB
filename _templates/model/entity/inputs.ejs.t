---
to: src/models/db/<%= Name %>/<%= Name %>.inputs.ts
---

import {Field, InputType} from "type-graphql";

@InputType()
export class <%= Name %>Input {
    /*
        Put your inputs here
    */
}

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

@InputType()
export class <%= Name %>Query extends <%= Name %>Input {
    @Field(()=><%= h.capitalize(keyType)%>, {nullable: true})
    <%= keyName %>: <%= h.changeCase.lower(keyType) %>
}
