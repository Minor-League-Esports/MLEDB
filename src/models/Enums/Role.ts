import {Field, InputType, registerEnumType} from "type-graphql";

export enum Role {
    PlayerA = "PLAYERA",
    PlayerB = "PLAYERB",
    PlayerC = "PLAYERC",
    PlayerD = "PLAYERD",
    ReserveA = "RESERVEA",
    ReserveB = "RESERVEB",
    ReserveC = "RESERVEC",
    NONE = "NONE"
}

@InputType()
class RoleInput {
    @Field(type => Role)
    role: Role;
}

registerEnumType(Role, {
    name: "Role"
})