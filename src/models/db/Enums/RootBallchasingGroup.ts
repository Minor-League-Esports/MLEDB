import {Field, InputType, registerEnumType} from "type-graphql";

export enum RootBallchasingGroup {
    META = "META",
    SCRIM = "SCRIM",
    LEAGUE = "LEAGUE",
}

@InputType()
export class DiscordRoleInput {
    @Field(() => RootBallchasingGroup)
    rootBallchasingGroup: RootBallchasingGroup;
}

registerEnumType(RootBallchasingGroup, {
    name: "RootBallchasingGroup"
});