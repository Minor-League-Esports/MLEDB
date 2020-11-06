import {Field, InputType} from "type-graphql";
import {OneToOne, Property} from "@mikro-orm/core";
import {Series} from "../Series/Series.type";
import {StreamType} from "../Enums/StreamType";

@InputType()
export class StreamEventInput {
    /*
        Put your inputs here
    */
    @Field(()=>String, {nullable:true})
    channel: string;

    @Field(()=>Number, {nullable:true})
    series: number;

    @Field(()=>Date, {nullable:true})
    event_time: Date;

    @Field(()=>String, {nullable:true})
    description:string;

    @Field(()=>StreamType, {nullable:true})
    format:StreamType;
}



@InputType()
export class StreamEventQuery extends StreamEventInput {
    @Field(()=>Number, {nullable: true})
    id: number
}
