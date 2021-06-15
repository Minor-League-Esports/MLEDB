import { Field, ObjectType } from "type-graphql";
import { Entity, Enum, ManyToOne, OneToOne, PrimaryKey, Property } from "@mikro-orm/core";
import { ScrimInput } from "./Scrim.inputs";
import { Player } from "../Player/Player.type";
import { ScrimType } from "../Enums/ScrimType";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { Mode } from "../Enums/Mode";
import { Series } from "../Series/Series.type";

@Entity()
@ObjectType()
export class Scrim extends BaseEntity {
    constructor(input: ScrimInput) {
        super();
        /*
            Assign all values from your CreateScrimInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Enum(() => Mode)
    @Field(() => Mode)
    mode: Mode;

    @ManyToOne(() => Player)
    @Field(() => Player)
    author: Player;

    @ManyToOne(() => Player)
    @Field(() => Player)
    host?: Player;

    @Enum(() => ScrimType)
    @Field(() => ScrimType)
    type: ScrimType;

    @Property({ columnType: "integer" })
    @Field(() => Number)
    baseScrimPoints: number;

    @OneToOne({ entity: () => Series, mappedBy: s => s.scrim })
    @Field(() => Series)
    series: Series;
}
