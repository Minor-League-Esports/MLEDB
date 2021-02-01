import {Field, InputType, registerEnumType} from "type-graphql";

export enum Mode{
    DOUBLES, 
    STANDARD,
}

@InputType()
export class ModeInput {
    @Field(() => Mode)
    mode: Mode;
}

registerEnumType(Mode, {
    name: "Mode"
});