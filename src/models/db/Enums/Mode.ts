import {Field, InputType, registerEnumType} from "type-graphql";

export enum Mode{
    DOUBLES, 
    STANDARD
}

// TODO: this function was cherry picked from another commit,
// can be overwritten in a conflict later if needed
export function modeToInt(mode: Mode): number {
    switch (mode) {
        case Mode.DOUBLES:
            return 2;

        case Mode.STANDARD:
            return 3;

        default:
            return 0;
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