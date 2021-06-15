import { Field, InputType, registerEnumType } from "type-graphql";

export enum AuthStatus {
    NONE = "NONE",
    EXPIRED = "EXPIRED",
    VALID = "VALID",
}

@InputType()
export class AuthStatusInput {
    @Field(() => AuthStatus)
    authstatus: AuthStatus;
}

registerEnumType(AuthStatus, {
    name: "AuthStatus",
});
