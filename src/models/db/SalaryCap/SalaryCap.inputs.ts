import { Field, InputType } from "type-graphql";
import { League } from "../Enums/League";

@InputType()
export class SalaryCapInput {
    /*
        Put your inputs here
    */

    @Field(() => League)
    league: League;

    @Field(() => Number)
    maxSalary: number;
}

@InputType()
export class SalaryCapQuery extends SalaryCapInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
