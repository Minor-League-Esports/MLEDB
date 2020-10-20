---
to: src/models/<%= Name %>/<%= Name %>.resolver.ts
---

import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {<%= Name %>} from "./<%= Name %>.type";
import {<%= Name %>Input, <%= Name %>Query} from "./<%= Name %>.inputs";
import {orm} from "../../index";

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

@Resolver(of => <%= Name %>)
export class <%= Name %>Resolver {

    // Return all instances of <%= Name %>
    @Query(() => [<%= Name %>])
    async all<%= Name %>s() {
        return await orm.em.find(<%= Name %>, {}, {populate:true});
    }

    @Query(() => <%= Name %>)
    async <%= h.changeCase.lower(name) %>(@Arg("<%= h.changeCase.lower(keyName) %>") <%= h.changeCase.lower(keyName) %>: <%= h.changeCase.lower(keyType) %>){
        return await orm.em.findOneOrFail(<%= Name %>, {<%= h.changeCase.lower(keyName) %>}, {populate:true});
    }

    @Query(()=> [<%= Name %>])
    async <%= h.inflection.pluralize(name)%>(@Arg("q") q: <%= Name %>Query){
        return await orm.em.find(<%= Name %>, Object.assign(q), {populate: true})
    }

    @Mutation(() => <%= Name %>)
    async create<%= Name %>(@Arg("data") data: <%= Name %>Input) {
        const <%= h.changeCase.lower(name) %> = new <%= Name %>(data);
        await orm.em.persistAndFlush([<%= h.changeCase.lower(name) %>]);
        return <%= h.changeCase.lower(name) %>;
    }

    @Mutation(() => <%= Name %>)
    async update<%= Name %>(@Arg("data") data: <%= Name %>Input, @Arg("<%= h.changeCase.lower(keyName) %>") <%= h.changeCase.lower(keyName) %>: <%= h.changeCase.lower(keyType) %>){
        let <%= h.changeCase.lower(name) %> = await orm.em.findOneOrFail(<%= Name %>, {<%= h.changeCase.lower(keyName) %>});
        <%= h.changeCase.lower(name) %> = Object.assign(<%= h.changeCase.lower(name) %>, data);
        await orm.em.persistAndFlush([<%= h.changeCase.lower(name) %>]);
        return <%= h.changeCase.lower(name) %>;
    }
}