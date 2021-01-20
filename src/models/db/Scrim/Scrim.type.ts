import {Field, ObjectType} from "type-graphql";
import {Entity, Enum, ManyToOne, PrimaryKey} from "@mikro-orm/core";
import {ScrimInput} from "./Scrim.inputs";
import {Mode} from "../Enums/Mode";
import {Player} from "../Player/Player.type";

@Entity()
@ObjectType()
export class Scrim {
    constructor(input: ScrimInput){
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

    @Enum()
    @Field(()=>Mode)
    mode: Mode;

    // TODO: Add Scrim Type here i.e. Casual, Comp, RR

    @ManyToOne(() => Player)
    @Field(()=>Player)
    author: Player;
}