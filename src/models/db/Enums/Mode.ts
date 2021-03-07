import {Field, InputType, registerEnumType} from "type-graphql";

export enum Mode {
    SOLO = "SOLO",
    DOUBLES = "DOUBLES",
    STANDARD = "STANDARD"
}

export function modeToString(mode: Mode): string {
    switch (mode) {
        case Mode.SOLO:
            return "solos";
            
        case Mode.DOUBLES:
            return "doubles";

        case Mode.STANDARD:
            return "standard";

        default:
            return "n/a";
    }

}

export function modeToInt(mode: Mode): number { 
    switch (mode) { 
        case Mode.SOLO:
            return 1;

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