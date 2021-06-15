import { Field, InputType } from "type-graphql";
import { League } from "../Enums/League";

@InputType()
export class TeamToCaptainInput {
    /*
        Put your inputs here
    */
    @Field(() => String, { nullable: true })
    team?: string;

    @Field(() => Number, { nullable: true })
    player?: number;

    @Field(() => League, { nullable: true })
    league?: League;
}

@InputType()
export class TeamToCaptainQuery extends TeamToCaptainInput {
    @Field(() => Number, { nullable: true })
    id?: number;
}
