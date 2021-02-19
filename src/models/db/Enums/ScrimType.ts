import {InputType, Field, registerEnumType} from "type-graphql";

export enum ScrimType {
    COMPETITIVE = "COMPETITIVE",
    CASUAL = "CASUAL",
    ROUND_ROBIN = "ROUND_ROBIN"
}

export function scrimTypeToString(scrimType: ScrimType): string { 
    return scrimType.toLowerCase().replace(/_/g, " ");
}

@InputType()
export class ScrimTypeInput {
    @Field(() => ScrimType)
    scrimType: ScrimType;
}

registerEnumType(ScrimType, {
    name: "ScrimType"
});