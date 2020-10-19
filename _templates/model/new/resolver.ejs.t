---
to: src/models/<%= Name %>/<%= Name %>.resolver.ts
---

import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {<%= Name %>} from "./<%= Name %>.type";
import {<%= Name %>Input} from "./<%= Name %>.inputs";
import {orm} from "../../index";

@Resolver(of => <%= Name %>)
export class <%= Name %>Resolver {

    // Return all instances of <%= Name %>
    @Query(() => [<%= Name %>])
    async all<%= Name %>s() {
        return await orm.em.find(<%= Name %>, {}, {populate:true});
    }

    @Query(() => <%= Name %>)
    async <%= h.changeCase.lower(name) %>(@Arg("id") id: number){
        return await orm.em.findOneOrFail(<%= Name %>, {id});
    }


    @Mutation(() => <%= Name %>)
    async create<%= Name %>(@Arg("data") data: <%= Name %>Input) {
        const <%= h.changeCase.lower(name) %> = new <%= Name %>(data);
        await orm.em.persistAndFlush([<%= h.changeCase.lower(name) %>]);
        return <%= h.changeCase.lower(name) %>;
    }

    @Mutation(() => <%= Name %>)
    async update<%= Name %>(@Arg("data") data: <%= Name %>Input, @Arg("id") id: number){
        let <%= h.changeCase.lower(name) %> = await orm.em.findOneOrFail(<%= Name %>, {id});
        <%= h.changeCase.lower(name) %> = Object.assign(<%= h.changeCase.lower(name) %>, data);
        await orm.em.persistAndFlush([<%= h.changeCase.lower(name) %>]);
        return <%= h.changeCase.lower(name) %>;
    }
}