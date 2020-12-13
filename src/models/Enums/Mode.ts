import {Field, InputType, registerEnumType} from "type-graphql";

export enum Mode{
    DOUBLES, 
    STANDARD
}

@InputType()
class ModeInput {
    @Field(type => Mode)
    mode: Mode;
}

registerEnumType(Mode, {
    name: "Mode"
})