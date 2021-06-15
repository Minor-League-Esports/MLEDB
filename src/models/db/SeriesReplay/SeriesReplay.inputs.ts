import { Field, InputType } from "type-graphql";
import { Map } from "../Enums/Map";

@InputType()
export class SeriesReplayInput {
    /*
        Put your inputs here
    */
    @Field(() => Map, { nullable: true })
    map?: Map;

    @Field(() => String, { nullable: true })
    match_guid?: string;

    @Field(() => Number, { nullable: true })
    duration?: number;

    @Field(() => Boolean, { nullable: true })
    overtime?: boolean;

    @Field(() => Number, { nullable: true })
    series?: number;

    @Field(() => String, { nullable: true })
    team?: string;

    @Field(() => Date, { nullable: true })
    played?: Date;
}

@InputType()
export class SeriesReplayQuery extends SeriesReplayInput {
    @Field(() => Number, { nullable: true })
    id: number;
}
