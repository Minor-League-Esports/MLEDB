import {Field, InputType} from "type-graphql";

@InputType()
export class SeasonInput {
    /*
        Put your inputs here
    */

    @Field(() => Date)
    startDate: Date;

    @Field(() => Date)
    endDate: Date;
}


@InputType()
export class SeasonQuery extends SeasonInput {
    @Field(() => Number, {nullable: true})
    id: number
}
