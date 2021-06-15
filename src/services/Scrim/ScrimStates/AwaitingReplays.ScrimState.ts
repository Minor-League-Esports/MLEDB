import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { ILogService } from "../../Log/LogService";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";

class AwaitingReplaysScrimState {
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    awaitingReplays = async (scrim: ScrimInternal): Promise<void> => {
        await this.ls.debug(
            `${(await this.discordClient.users.fetch(scrim.hostDiscordId)).tag ?? "User not found"}`,
            scrim.state
        );
    };
}

const _scrimStateFunc = new AwaitingReplaysScrimState();
export const awaitingReplays = _scrimStateFunc.awaitingReplays.bind(_scrimStateFunc);
