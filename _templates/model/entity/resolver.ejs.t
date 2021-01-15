---
to: src/models/db/<%= Name %>/<%= Name %>.resolver.ts
---

import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {<%= Name %>} from "./<%= Name %>.type";
import {<%= Name %>Input, <%= Name %>Query} from "./<%= Name %>.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";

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
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of <%= Name %>
    @Query(() => [<%= Name %>])
    async <%= h.inflection.pluralize(h.inflection.camelize("all"+name, true)) %>() {
        return await this.orm.em.find(<%= Name %>, {}, {populate:true});
    }

    @Query(() => <%= Name %>)
    async <%= h.inflection.camelize(name, true) %>(@Arg("<%= h.changeCase.lower(keyName) %>") <%= h.changeCase.lower(keyName) %>: <%= h.changeCase.lower(keyType) %>){
        return await this.orm.em.findOneOrFail(<%= Name %>, {<%= h.changeCase.lower(keyName) %>}, {populate:true});
    }

    @Query(()=> [<%= Name %>])
    async <%= h.inflection.pluralize(h.inflection.camelize(name, true))%>(@Arg("q") q: <%= Name %>Query){
        return await this.orm.em.find(<%= Name %>, Object.assign(q), {populate: true})
    }

    @Mutation(() => <%= Name %>)
    async create<%= Name %>(@Arg("data") data: <%= Name %>Input) {
        const <%= h.inflection.camelize(name, true) %> = new <%= Name %>(data);
        await this.orm.em.persistAndFlush([<%= h.inflection.camelize(name, true) %>]);
        return <%= h.inflection.camelize(name, true) %>;
    }

    @Mutation(() => <%= Name %>)
    async update<%= Name %>(@Arg("data") data: <%= Name %>Input, @Arg("<%= h.changeCase.lower(keyName) %>") <%= h.changeCase.lower(keyName) %>: <%= h.changeCase.lower(keyType) %>){
        let <%= h.inflection.camelize(name, true) %> = await this.orm.em.findOneOrFail(<%= Name %>, {<%= h.changeCase.lower(keyName) %>});
        <%= h.inflection.camelize(name, true) %> = Object.assign(<%= h.inflection.camelize(name, true) %>, data);
        await this.orm.em.persistAndFlush([<%= h.inflection.camelize(name, true) %>]);
        return <%= h.inflection.camelize(name, true) %>;
    }
}