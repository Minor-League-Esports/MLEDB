import {Entity, PrimaryKey, Property} from "@mikro-orm/core";
import {ChannelType} from "../Enums/ChannelType";

@Entity()
export class ChannelMap {
    /*
        Put your properties here
    */
    @PrimaryKey()
    channelType: ChannelType;
    
    @Property()
    channelId: string;
}