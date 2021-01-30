import {Field, InputType} from "type-graphql";

@InputType()
export class PsyonixApiResultInput {
    @Field(() => String)
    account?: string;

    @Field(() => Date)
    timestamp: Date;

    // PsyonixApiPlayerSkills fields...
    @Field(() => Number)
    playlist: number;
    
    @Field(() => Number)
    tier: number;

    @Field(() => Number)
    division: number;

    @Field(() => Number)
    skill: number;

    @Field(() => Number)
    matchesPlayed: number;

    @Field(() => Number)
    winStreak: number;

    @Field(() => Number)
    sigma: number;

    @Field(() => Number)
    mu: number;
}

@InputType()
export class PsyonixApiResultQuery extends PsyonixApiResultInput {
    @Field(() => Number, {nullable: true})
    id: number
}
