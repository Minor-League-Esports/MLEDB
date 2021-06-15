import { Field, ObjectType } from "type-graphql";
import { Entity, ManyToOne, PrimaryKey, Property } from "@mikro-orm/core";
import { EligibilityDataInput } from "./EligibilityData.inputs";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { Player } from "../Player/Player.type";
import { Scrim } from "../Scrim/Scrim.type";

@Entity()
@ObjectType()
export class EligibilityData extends BaseEntity {
    constructor(input: EligibilityDataInput) {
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
    @Field(() => Number)
    id: number;

    @ManyToOne(() => Player)
    @Field(() => Player)
    player: Player;

    @ManyToOne(() => Scrim)
    @Field(() => Scrim)
    scrim: Scrim;

    @Property()
    @Field(() => Number)
    scrimPoints: number;
}
