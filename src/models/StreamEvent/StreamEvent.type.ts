import {Field, ObjectType} from "type-graphql";
import {Entity, OneToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {StreamEventInput} from "./StreamEvent.inputs";
import {Series} from "../Series/Series.type";
import {StreamType} from "../Enums/StreamType";

@Entity()
@ObjectType()
export class StreamEvent {
    constructor(input: StreamEventInput) {
        /*
            Assign all values from your CreateStreamEventInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @Property()
    @Field(() => String)
    channel: string;

    @OneToOne({nullable: true, entity: () => Series})
    @Field(() => Series, {nullable: true})
    series: Series;

    @Property()
    @Field(() => Date)
    event_time: Date;

    @Property()
    @Field(() => String)
    description: string;

    @Property()
    @Field(() => StreamType)
    format: StreamType;
}