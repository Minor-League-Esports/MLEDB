import { Field, InputType } from "type-graphql";
import { PlayerInput } from "../Player/Player.inputs";

@InputType()
export class PlayerHistoryInput extends PlayerInput {
    /*
        Put your inputs here
    */
}

@InputType()
export class PlayerHistoryQuery extends PlayerHistoryInput {
    @Field(() => Number, { nullable: true })
    historyId?: number;
}
