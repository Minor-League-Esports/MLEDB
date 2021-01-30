import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {PsyonixApiResultInput} from "./PsyonixApiResult.inputs";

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

    @Property()
    @Field(() => String)
    account: string;

    @Property()
    @Field(() => Date)
    timestamp: Date;

    // PsyonixApiPlayerSkills fields
    @Property()
    @Field(() => Number)
    playlist: number;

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