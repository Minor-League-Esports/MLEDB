import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimStateService} from "../ScrimStateService";

export const awaitingReplays = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    await sss.dls.debug(`${await sss.discordClient.users.fetch(scrim.hostDiscordId) ?? "User not found"}`, scrim.state);
};
