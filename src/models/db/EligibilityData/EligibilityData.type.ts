import {Field, ObjectType} from "type-graphql";
import {Entity, PrimaryKey} from "@mikro-orm/core";
import {EligibilityDataInput} from "./EligibilityData.inputs";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";

@Entity()
@ObjectType()
export class EligibilityData extends BaseEntity {
    constructor(input: EligibilityDataInput){
        super();
        /*
            Assign all values from your CreateEligibilityDataInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Field(() => Number)
    player: number;

    @Field(() => Number)
    scrim: number;

    @Field(() => Number)
    scrimPoints: number;
}
