import {Field, ObjectType} from "type-graphql";
import {Entity, Enum, ManyToOne, PrimaryKey} from "@mikro-orm/core";
import {ScrimInput} from "./Scrim.inputs";
import {Player} from "../Player/Player.type";
import {ScrimType} from "../../internal/Scrim/ScrimType";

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

    @ManyToOne(() => Player)
    @Field(() => Player)
    author: Player;

    @Enum(()=>ScrimType)
    @Field(() => ScrimType)
    type: ScrimType;

    /**
     * TODO:
     * Generate a Series object
     * Attach a scrimId instead of fixtureId
     */
}