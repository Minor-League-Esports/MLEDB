import {Field, ObjectType} from "type-graphql";
import {Entity, ManyToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {PsyonixApiResultInput} from "./PsyonixApiResult.inputs";
import { PlayerAccount } from "../PlayerAccount/PlayerAccount.type";

@Entity()
@ObjectType()
export class PsyonixApiResult {
    constructor(input: PsyonixApiResultInput){
        /*
            Assign all values from your CreatePsyonixApiResultInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    // @Property()
    // @Field(() => String)
    // account: string;
    @ManyToOne(() => PlayerAccount)
    @Field(() => PlayerAccount)
    playerAccount: PlayerAccount;

    @Property()
    @Field(() => Date)
    timestamp: Date;

    // PsyonixApiPlayerSkills fields
    @Property()
    @Field(() => Number)
    playlist: number;

    @Property()
    @Field(() => Number)
    tier: number;
    
    @Property()
    @Field(() => Number)
    division: number;
    
    @Property()
    @Field(() => Number)
    skill: number;

    @Property()
    @Field(() => Number)
    matchesPlayed: number;

    @Property()
    @Field(() => Number)
    winStreak: number;

    @Property()
    @Field(() => Number)
    sigma: number;

    @Property()
    @Field(() => Number)
    mu: number;
}