import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey} from "@mikro-orm/core";
import {PsyonixApiResultInput} from "./PsyonixApiResult.inputs";

@Entity()
@ObjectType()
export class PsyonixApiResult {
    constructor(input: PsyonixApiResultInput){
        /*
            Assign all values from your CreatePsyonixApiResultInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;
}