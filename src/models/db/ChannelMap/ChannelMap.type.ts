import { Entity, PrimaryKey, Property } from "@mikro-orm/core";
import { ChannelType } from "../Enums/ChannelType";
import { BaseEntity } from "../BaseEntity/BaseEntity.type";

@Entity()
export class ChannelMap extends BaseEntity {
    /*
        Put your properties here
    */
    @PrimaryKey()
    channelType: ChannelType;

    @Property()
    channelId: string;
}
