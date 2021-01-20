import {Field, InputType, registerEnumType} from "type-graphql";

export enum Mode {
    // TODO: Remove the SOLOS option once testing is complete
    SOLO,
    DOUBLES,
    STANDARD
}

export function modeToString(mode: Mode): string {
    switch (mode) {
        // TODO: Remove the SOLOS option once testing is complete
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
        // TODO: Remove the SOLOS option once testing is complete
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