import { Field, ObjectType } from "type-graphql";
import { Entity, EntityData, PrimaryKey, Property, Unique } from "@mikro-orm/core";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { League } from "../Enums/League";

@Entity()
@ObjectType()
@Unique({ properties: ["league"] })
export class LeagueBranding extends BaseEntity {
    constructor(input: EntityData<LeagueBranding>) {
        super();
        /*
            Assign all values from your CreateLeagueBrandingInput here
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
    @Field(() => League)
    league: League;

    //Formatted as a hex value with #
    //Example: #C2C2C2
    @Property()
    @Field(() => String)
    color: string;

    @Property()
    @Field(() => String)
    badgeImgLink: string;

    @Property({ nullable: true })
    @Field(() => String, { nullable: true })
    discordEmojiId: string;
}
