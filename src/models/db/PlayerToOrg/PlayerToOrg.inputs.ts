import { Field, InputType } from "type-graphql";
import { OrgTeam } from "../Enums/OrgTeam";

@InputType()
export class PlayerToOrgInput {
    /*
        Put your inputs here
    */
    @Field(() => Number, { nullable: true })
    player: number;

    @Field(() => OrgTeam, { nullable: true })
    orgTeam: OrgTeam;
}

@InputType()
export class PlayerToOrgQuery extends PlayerToOrgInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
