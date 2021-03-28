import {Field, InputType} from "type-graphql";

@InputType()
export class RootBallchasingGroupIdInput {
    /*
        Put your inputs here
    */
}



@InputType()
export class RootBallchasingGroupIdQuery extends RootBallchasingGroupIdInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
