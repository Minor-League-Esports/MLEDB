import { Field, InputType, registerEnumType } from "type-graphql";

export enum Color {
    BLUE = "BLUE",
    ORANGE = "ORANGE",
}
@InputType()
export class ColorInput {
    @Field(() => Color)
    color: Color;
}

registerEnumType(Color, {
    name: "Color",
});
