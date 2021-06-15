import { Field, InputType } from "type-graphql";
import { League } from "../Enums/League";
import { Role } from "../Enums/Role";
import { Platform } from "../Enums/Platform";
import { Timezone } from "../Enums/Timezone";
import { ModePreference } from "../Enums/ModePreference";

@InputType()
export class PlayerInput {
    /*
        Put your inputs here
    */
    @Field(() => Number, { nullable: true })
    mleid?: number;

    @Field(() => String, { nullable: true })
    name?: string;

    @Field(() => Number, { nullable: true })
    salary?: number;

    @Field(() => String, { nullable: true })
    team?: string;

    @Field(() => League, { nullable: true })
    league?: League;

    @Field(() => Role, { nullable: true })
    role?: Role;

    @Field(() => Platform, { nullable: true })
    preferredPlatform?: Platform;

    @Field(() => ModePreference, { nullable: true })
    modePreference?: ModePreference;

    @Field(() => Number, { nullable: true })
    peakMMR?: number;

    @Field(() => Timezone, { nullable: true })
    timezone?: Timezone;

    @Field(() => String, { nullable: true })
    discordId?: string;
}

@InputType()
export class PlayerQuery extends PlayerInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
