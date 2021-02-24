import {Field, ObjectType} from "type-graphql";
import {Entity, Enum, ManyToOne, PrimaryKey} from "@mikro-orm/core";
import {ScrimInput} from "./Scrim.inputs";
import {Player} from "../Player/Player.type";
import {ScrimType} from "../Enums/ScrimType";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";
import { Mode } from "../Enums/Mode";

@Entity()
@ObjectType()
export class Scrim extends BaseEntity{
    constructor(input: ScrimInput){
        super();
        /*
            Assign all values from your CreateScrimInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Enum(() => Mode)
    @Field(() => Mode)
    mode: Mode;

    @ManyToOne(() => Player)
    @Field(() => Player)
    author: Player;

    @ManyToOne(() => Player)
    @Field(() => Player)
    host?: Player;

    @Enum(()=>ScrimType)
    @Field(() => ScrimType)
    type: ScrimType;

    @Field(() => Number)
    baseScrimPoints: number;

    /**
     * TODO:
     * Generate a Series object
     * Attach a scrimId instead of fixtureId
     */
}