import {IChannelMapService} from "../../services/ChannelMap/ChannelMapService";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {Client, GuardFunction} from "@typeit/discord";
import {ChannelType} from "../../models/db/Enums/ChannelType";

class ChannelGuard {
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    Init(type: ChannelType): GuardFunction<"message"> {
        if (type === ChannelType.DIRECT_MESSAGE) {
            // Direct Message
            return async (
                [message],
                client,
                next
            ) => {
                if(message.channel.type === "dm") await next();
            }
        } else {
            return async (
                [message],
                client,
                next
            ) => {
                // We check the expected channel every time because it /can/ update and we aren't
                // using a global state manager. So this needs to be inside the function.
                // Redis is caching this info so it should be quick enough.
                const expectedChannel = await this.channelMapService.getChannelIdByType(type);
                if(message.channel.id === expectedChannel) await next();
            }
        }
    }
}

const output = new ChannelGuard();
export const ChannelTypeGuard =  output.Init.bind(output);