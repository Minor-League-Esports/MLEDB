import { Field, InputType, registerEnumType } from "type-graphql";

export enum Mode {
    DOUBLES,
    STANDARD
}
export function modeToString(mode: Mode): string {
    switch (mode) {
        case Mode.DOUBLES:
            return "doubles";

        case Mode.STANDARD:
            return "standard";

        default:
            return "n/a";
    }

}

@InputType()
export class ModeInput {
    @Field(() => Mode)
    mode: Mode;
}

registerEnumType(Mode, {
    name: "Mode"
});