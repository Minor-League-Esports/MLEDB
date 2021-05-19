import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {PlayerToOrgInput} from "./PlayerToOrg.inputs";
import {Player} from "../Player/Player.type";
import {OrgTeam} from "../Enums/OrgTeam";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
@Unique({properties: ["player", "orgTeam"]})
export class PlayerToOrg extends BaseEntity{
    constructor(input: PlayerToOrgInput) {
        super();
        /*
            Assign all values from your CreatePlayerToOrgInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    // Hide from GraphQL
    @ManyToOne(() => Player)
    player: Player;

    @Field(() => OrgTeam)
    @Property()
    orgTeam: OrgTeam;

    @Field(() => Boolean, {defaultValue: false})
    @Property({default: false})
    admin: boolean;
}