import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {PlayerToOrgInput} from "./PlayerToOrg.inputs";
import {Player} from "../Player/Player.type";
import {OrgTeam} from "../Enums/OrgTeam";

@Entity()
@ObjectType()
export class PlayerToOrg {
    constructor(input: PlayerToOrgInput) {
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
}