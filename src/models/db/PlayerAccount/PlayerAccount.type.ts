import { Field, ObjectType } from "type-graphql";
import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property, Unique } from "@mikro-orm/core";
import { PlayerAccountInput } from "./PlayerAccount.inputs";
import { Player } from "../Player/Player.type";
import { Platform } from "../Enums/Platform";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { PsyonixApiResult } from "../PsyonixApiResult/PsyonixApiResult.type";

@Entity()
@ObjectType()
@Unique({ properties: ["platformId", "platform"] })
@Unique({ properties: ["tracker"] })
export class PlayerAccount extends BaseEntity {
    constructor(input: PlayerAccountInput) {
        super();
        /*
            Assign all values from your CreatePlayerAccountInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Property()
    @Field(() => Platform)
    platform: Platform;

    @Property({ nullable: true })
    @Field(() => String, { nullable: true })
    tracker: string;

    @ManyToOne(() => Player, { default: -1 })
    @Field(() => Player)
    player: Player;

    @Property({ default: "", columnType: "text", nullable: true })
    @Field(() => String)
    platformId: string;

    @OneToMany({
        entity: () => PsyonixApiResult,
        mappedBy: par => par.playerAccount,
    })
    apiResults = new Collection<PsyonixApiResult>(this);
}
