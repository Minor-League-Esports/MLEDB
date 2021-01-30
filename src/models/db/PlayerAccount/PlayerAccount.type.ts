import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, OneToMany, PrimaryKey, Property, Unique} from "@mikro-orm/core";
import {PlayerAccountInput} from "./PlayerAccount.inputs";
import {Player} from "../Player/Player.type";
import {Platform} from "../Enums/Platform";
import { PsyonixApiResult } from "../PsyonixApiResult/PsyonixApiResult.type";

@Entity()
@ObjectType()
export class PlayerAccount {
    constructor(input: PlayerAccountInput) {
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

    @Property()
    @Field(() => String)
    @Unique()
    tracker: string;

    @ManyToOne(() => Player, {default: -1})
    @Field(() => Player)
    player: Player

    @Property({nullable: true})
    @Field(() => String)
    @Unique()
    platformID: string;

    @OneToMany(() => PsyonixApiResult, psyonixApiResult => psyonixApiResult.playerAccount)
    @Field(() => [PsyonixApiResult])
    psyonixApiResults: PsyonixApiResult[]
}