import { Field, InputType } from "type-graphql";
import { League } from "../Enums/League";

@InputType()
export class DraftOrderInput {
    /*
        Put your inputs here
    */
    @Field(() => Number, { nullable: true })
    season?: number;

    @Field(() => String, { nullable: true })
    team?: string;

    @Field(() => League, { nullable: true })
    league?: League;

    @Field(() => Number, { nullable: true })
    round?: number;

    @Field(() => Number, { nullable: true })
    pick?: number;
}

@InputType()
export class DraftOrderQuery extends DraftOrderInput {
    @Field(() => Number, { nullable: true })
    id?: number;
}
