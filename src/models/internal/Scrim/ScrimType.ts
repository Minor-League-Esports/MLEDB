export enum ScrimType {
    COMPETITIVE = "COMPETITIVE",
    SLIGHT_COMPETITIVE = "SLIGHT_COMPETITIVE",
    CASUAL = "CASUAL",
    ROUND_ROBIN = "ROUND_ROBIN"
}

export function scrimTypeToString(scrimType: ScrimType): string { 
    return scrimType.toLowerCase().replace(/_/g, " ");
}