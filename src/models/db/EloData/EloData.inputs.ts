import {Field, InputType} from "type-graphql";

@InputType()
export class EloDataInput {
    /*
        Put your inputs here
    */
    @Field(() => Number, {nullable: true})
    player: number;

    @Field(() => Number, {nullable: true})
    replay: number;

    @Field(() => Number, {nullable: true})
    elo: number;

    @Field(() => Number, {nullable: true})
    previousNode: number;

    @Field(() => Number, {nullable: true})
    nextNode: number;

    @Field(() => Number, {nullable: true})
    chain: number;

}



@InputType()
export class EloDataQuery extends EloDataInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
