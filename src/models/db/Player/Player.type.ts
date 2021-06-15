import { Field, ObjectType } from "type-graphql";
import { Collection, Entity, Enum, Index, ManyToOne, OneToMany, PrimaryKey, Property, Unique } from "@mikro-orm/core";
import { PlayerInput } from "./Player.inputs";
import { PlayerAccount } from "../PlayerAccount/PlayerAccount.type";
import { Team } from "../Team/Team.type";
import { League } from "../Enums/League";
import { Role } from "../Enums/Role";
import { Platform } from "../Enums/Platform";
import { Timezone } from "../Enums/Timezone";
import { PlayerToOrg } from "../PlayerToOrg/PlayerToOrg.type";
import { OrgTeam } from "../Enums/OrgTeam";
import { ModePreference } from "../Enums/ModePreference";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity({ abstract: true })
@ObjectType()
@Index({ properties: ["mleid"] })
export abstract class PlayerCore extends BaseEntity {
    @Property()
    @Field(() => Number)
    mleid: number;

    @Field(() => String)
    @Property()
    name: string;

    @Field(() => Number)
    @Property({ default: "-1.0", defaultRaw: "-1.0", columnType: "real" })
    salary: number;

    @Field(() => Team)
    @ManyToOne(() => Team, { default: "FA" })
    team: Team;

    @Field(() => League, { defaultValue: League.UNKNOWN })
    @Property({ default: League.UNKNOWN })
    league: League;

    @Field(() => Role, { defaultValue: Role.NONE })
    @Property({ nullable: true })
    role: Role;

    @Field(() => Platform, { nullable: true })
    @Property({ nullable: true })
    preferredPlatform: Platform;

    @Field(() => Number, { nullable: true, defaultValue: 0 })
    @Property({ nullable: true, default: 0 })
    peakMMR: number;

    @Field(() => Timezone, { defaultValue: Timezone.UNKNOWN })
    @Property({ default: Timezone.UNKNOWN })
    timezone: Timezone;

    @Field(() => String, { nullable: true })
    @Property({ nullable: true })
    discordId: string;

    @Field(() => ModePreference, { defaultValue: ModePreference.BOTH })
    @Enum({ items: () => ModePreference, default: ModePreference.BOTH })
    modePreference: ModePreference;

    @Field(() => Number)
    elo: number;

    @Field(() => Boolean, { defaultValue: false })
    @Property({ default: false })
    suspended: boolean;
}

@Entity()
@ObjectType()
@Unique({ properties: ["name"] })
export class Player extends PlayerCore {
    constructor(input?: PlayerInput) {
        /*
            Assign all values from your CreatePlayerInput here
        */
        super();
        if (input) {
            Object.assign(this, input);
        }
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Field(() => [PlayerAccount])
    @OneToMany(() => PlayerAccount, "player")
    accounts = new Collection<PlayerAccount>(this);

    @Field(() => [OrgTeam], { defaultValue: [] })
    @OneToMany(() => PlayerToOrg, pto => pto.player, { lazy: false })
    orgTeams = new Collection<PlayerToOrg>(this);
}
