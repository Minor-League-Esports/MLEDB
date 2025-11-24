import { Field, ObjectType } from "type-graphql";
import { Collection, Entity, ManyToOne, OneToMany, OneToOne, PrimaryKey, Property } from "@mikro-orm/core";
import { TeamInput } from "./Team.inputs";
import { Player } from "../Player/Player.type";
import { Division } from "../Division/Division.type";
import { TeamToCaptain } from "../TeamToCaptain/TeamToCaptain.type";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { TeamBranding } from "../TeamBranding/TeamBranding.type";

@Entity({ schema: 'mledb' })
@ObjectType()
export class Team extends BaseEntity {
    constructor(input: TeamInput) {
        super();
        /*
            Assign all values from your CreateTeamInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => String)
    name: string;

    @OneToMany(() => Player, p => p.team)
    @Field(() => [Player], { defaultValue: [] })
    players = new Collection<Player>(this);

    @ManyToOne(() => Division, { default: "N/A" })
    @Field(() => Division)
    division: Division

    @OneToOne({ entity: () => Player, nullable: true })
    @Field(() => Player, { nullable: true })
    franchiseManager: Player | undefined | null

    @OneToOne({ entity: () => Player, nullable: true })
    @Field(() => Player, { nullable: true })
    generalManager: Player | undefined | null

    @OneToOne({ entity: () => Player, nullable: true })
    @Field(() => Player, { nullable: true })
    doublesAssistantGeneralManager: Player | undefined | null

    @OneToOne({ entity: () => Player, nullable: true })
    @Field(() => Player, { nullable: true })
    standardAssistantGeneralManager: Player | undefined | null

    @Field(() => [Player], { nullable: true })
    @OneToMany(() => TeamToCaptain, ttc => ttc.team)
    captains = new Collection<TeamToCaptain>(this);

    @OneToOne({ entity: () => Player, nullable: true })
    @Field(() => Player, { nullable: true })
    prSupport: Player | undefined | null

    @Field(() => Number, { defaultValue: 0 })
    averageSalary: number

    @Field(() => Number, { defaultValue: 0 })
    totalSalary: number

    @Property({ default: "" })
    @Field(() => String, { defaultValue: "" })
    callsign: string;

    @OneToOne({ nullable: true, entity: () => TeamBranding })
    @Field(() => TeamBranding, { nullable: true })
    branding?: TeamBranding;
}