import { Field, InputType, registerEnumType } from "type-graphql";

export enum Role {
    PlayerA = "PLAYERA",
    PlayerB = "PLAYERB",
    PlayerC = "PLAYERC",
    PlayerD = "PLAYERD",
    PlayerE = "PLAYERE",
    PlayerF = "PLAYERF",
    PlayerG = "PLAYERG",
    PlayerH = "PLAYERH",
    ReserveA = "RESERVEA",
    ReserveB = "RESERVEB",
    ReserveC = "RESERVEC",
    NONE = "NONE",
}

@InputType()
export class RoleInput {
    @Field(() => Role)
    role: Role;
}

registerEnumType(Role, {
    name: "Role",
});
