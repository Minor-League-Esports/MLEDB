---
to: src/models/Enums/db/<%= Name %>.ts
---

import {Field, InputType, registerEnumType} from "type-graphql";

export enum <%= Name %>{

}

@InputType()
export class <%= Name %>Input {
    @Field(() => <%= Name %>)
    <%= h.changeCase.lower(name) %>: <%= Name %>;
}

registerEnumType(<%= Name %>, {
    name: "<%= Name %>"
});