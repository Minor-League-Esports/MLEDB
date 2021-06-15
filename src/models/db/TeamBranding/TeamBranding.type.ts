import { Field, ObjectType } from "type-graphql";
import { Entity, EntityData, OneToOne, PrimaryKey, Property } from "@mikro-orm/core";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";
import { Team } from "../Team/Team.type";

@Entity()
@ObjectType()
export class TeamBranding extends BaseEntity {
    constructor(input: EntityData<TeamBranding>) {
        super();
        /*
            Assign all values from your CreateTeamBrandingInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    id: number;

    @OneToOne(() => Team)
    @Field(() => Team)
    team: Team;

    //Formatted as a hex value with #
    //Example: #C2C2C2
    @Property()
    @Field(() => String)
    primaryColor: string;

    //Formatted as a hex value with #
    //Example: #C2C2C2
    @Property()
    @Field(() => String)
    secondaryColor: string;

    @Property()
    @Field(() => String)
    logoImgLink: string;

    @Property({ nullable: true })
    @Field(() => String, { nullable: true })
    discordEmojiId: string;
}
