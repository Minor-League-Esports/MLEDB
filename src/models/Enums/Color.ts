import {Field, InputType, registerEnumType} from "type-graphql";

export enum Color {
    BLUE = "BLUE",
    ORANGE = "ORANGE"
}

@InputType()
class ColorInput {
    @Field(type => Color)
    color: Color;
}

registerEnumType(Color, {
    name: "Color"
})