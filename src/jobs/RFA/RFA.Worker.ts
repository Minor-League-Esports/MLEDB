import {Job} from "bullmq";
import {Worker} from "../helpers/Worker";
import {Jobs} from "../helpers/Jobs";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {IChannelMapService} from "../../services/ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {Client} from "@typeit/discord";
import {TextChannel} from "discord.js";
import {IPlayerService} from "../../services/Player/PlayerService";
import {Role} from "../../models/db/Enums/Role";
import { IDiscordLogService } from "../../services/DiscordLog/DiscordLogService";

class RFAWorker extends Worker {
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.DiscordLogService) discordLogService: IDiscordLogService;

    readonly handler = async (job: Job): Promise<void> => {
        const player = await this.playerService.getPlayerByMLEID(job.data.mleid);
        await this.playerService.updatePlayer({team: "FA", role: Role.NONE}, player.id);
        await this.discordLogService.log(`<@${player.discordId}> (${player.name}) is no longer an RFA!`, "RFA Expiration");
    }

    jobType() {
        return Jobs.RFA;
    }

    constructor() {
        super();
    }
}

const _RFAWorker = new RFAWorker();
export {_RFAWorker as RFAWorker};