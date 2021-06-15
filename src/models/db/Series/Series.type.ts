import { Field, ObjectType } from "type-graphql";
import {
    Collection,
    Entity,
    Enum,
    ManyToOne,
    OneToMany,
    OneToOne,
    PrimaryKey,
    Property,
    Unique,
} from "@mikro-orm/core";
import { SeriesInput } from "./Series.inputs";
import { League } from "../Enums/League";
import { Fixture } from "../Fixture/Fixture.type";
import { StreamEvent } from "../StreamEvent/StreamEvent.type";
import { SeriesReplay } from "../SeriesReplay/SeriesReplay.type";
import { Scrim } from "../Scrim/Scrim.type";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { Mode } from "../Enums/Mode";

@Entity()
@ObjectType()
@Unique({ properties: ["league", "fixture", "mode"] })
// TODO: Ensure that either a fixture or scrim ID exists ?
export class Series extends BaseEntity {
    constructor(input: SeriesInput) {
        super();
        /*
            Assign all values from your CreateSeriesInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Property({ default: League.UNKNOWN })
    @Field(() => League)
    league: League;

    @Property({ nullable: true })
    @Field(() => Date, { nullable: true })
    submission_timestamp?: Date;

    @Property({ nullable: true })
    @Field(() => Date, { nullable: true })
    scheduled_time?: Date;

    @Property({ default: false, columnType: "boolean" })
    @Field(() => Boolean)
    fullNcp: boolean;

    @Enum(() => Mode)
    @Field(() => Mode)
    mode: Mode;

    /**
     * A null value for a fixture indicates a scrim
     */
    @ManyToOne(() => Fixture, { nullable: true })
    @Field(() => Fixture, { nullable: true })
    fixture?: Fixture;

    @OneToOne({ entity: () => Scrim, nullable: true, owner: true })
    @Field(() => Scrim, { nullable: true })
    scrim?: Scrim;

    @OneToOne({
        nullable: true,
        entity: () => StreamEvent,
        mappedBy: se => se.series,
    })
    @Field(() => StreamEvent, { nullable: true })
    stream_event?: StreamEvent;

    @OneToMany(() => SeriesReplay, sr => sr.series)
    @Field(() => [SeriesReplay])
    replays = new Collection<SeriesReplay>(this);

    @Property({ nullable: true })
    @Field(() => String, { nullable: true })
    stream_event_message_id?: string;
}
