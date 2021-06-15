import { Field, InputType, registerEnumType } from "type-graphql";

export enum DiscordRole {
    BOT_TEAM = "822356203388010506",
}

@InputType()
export class DiscordRoleInput {
    @Field(() => DiscordRole)
    discordRole: DiscordRole;
}

registerEnumType(DiscordRole, {
    name: "DiscordRole",
});
