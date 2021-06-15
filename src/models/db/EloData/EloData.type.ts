import { Field, ObjectType } from "type-graphql";
import { Entity, ManyToOne, OneToOne, PrimaryKey, Property, Unique } from "@mikro-orm/core";
import { EloDataInput } from "./EloData.inputs";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { Player } from "../Player/Player.type";
import { SeriesReplay } from "../SeriesReplay/SeriesReplay.type";
import { League } from "../Enums/League";

@Entity()
@ObjectType()
@Unique({ properties: ["nextNode"] })
@Unique({ properties: ["previousNode"] })
@Unique({ properties: ["player", "replay"] })
export class EloData extends BaseEntity {
    constructor(input: EloDataInput) {
        super();
        /*
            Assign all values from your CreateEloDataInput here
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

    //Should only be null on initial node
    @ManyToOne(() => SeriesReplay, { nullable: true, cascade: [] })
    @Field(() => SeriesReplay, { nullable: true })
    replay: SeriesReplay;

    @Property({ columnType: "real" })
    @Field(() => Number)
    elo: number;

    //Should only be null on initial node creation
    @OneToOne({ entity: () => EloData, nullable: true })
    @Field(() => EloData, { nullable: true })
    previousNode?: EloData;

    //Will be null until next node is generated
    @OneToOne({ entity: () => EloData, nullable: true })
    @Field(() => EloData, { nullable: true })
    nextNode?: EloData;

    //Chain is for when a player changes leagues and starts a new initial node. Everytime a new initial node is created for a player this should +1 from the previous chain number
    @Property({ default: 0 })
    @Field(() => Number, { defaultValue: 0 })
    chain: number;

    @Property({ nullable: true })
    @Field(() => League, { nullable: true })
    league: League;
}
