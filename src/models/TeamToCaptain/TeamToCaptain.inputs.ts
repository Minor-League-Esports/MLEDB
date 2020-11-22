import {Field, InputType} from "type-graphql";

@InputType()
export class TeamToCaptainInput {
    /*
        Put your inputs here
    */
    @Field(() => String)
    team: string;

    @Field(() => Number)
    player: number
}


@InputType()
export class TeamToCaptainQuery extends TeamToCaptainInput {
    @Field(() => Number, {nullable: true})
    id: number
}
