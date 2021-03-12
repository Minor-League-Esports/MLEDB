import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {lazyInject} from "../../inversify.config";
import {IDiscordLogService} from "../../DiscordLog/DiscordLogService";
import {Client} from "@typeit/discord";
import {TYPES} from "../../types";

class CollectReplaysScrimState {
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    
    collectReplays = async (scrim: ScrimInternal): Promise<void> => {
        await this.dls.debug(`${(await this.discordClient.users.fetch(scrim.hostDiscordId)).tag ?? "User not found"}`, scrim.state);
    };
}

const _scrimStateFunc = new CollectReplaysScrimState();
export const collectReplays = _scrimStateFunc.collectReplays.bind(_scrimStateFunc);
