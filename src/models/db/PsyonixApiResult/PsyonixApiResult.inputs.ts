import {Field, InputType} from "type-graphql";

@InputType()
export class PsyonixApiResultInput {
    /*
        Put your inputs here
    */
}



@InputType()
export class PsyonixApiResultQuery extends PsyonixApiResultInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
