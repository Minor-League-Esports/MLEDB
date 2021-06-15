import { Job } from "bullmq";
import { BaseWorker } from "../helpers";
import { Jobs } from "../helpers";
import { lazyInject } from "../../services/inversify.config";
import { TYPES } from "../../services/types";
import { IChannelMapService } from "../../services/ChannelMap/ChannelMapService";
import { Client } from "@typeit/discord";
import { IPlayerService } from "../../services/Player/PlayerService";
import { Role } from "../../models/db/Enums/Role";
import { ILogService } from "../../services/Log/LogService";
import { IFranchiseStaffService } from "../../services/FranchiseStaff/FranchiseStaffService";
import { IDiscordHelperService } from "../../services/DiscordHelper/DiscordHelperService";

class RFAWorker extends BaseWorker {
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.FranchiseStaffService)
    franchiseStaffService: IFranchiseStaffService;
    @lazyInject(TYPES.LogService) logService: ILogService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;

    readonly handler = async (job: Job): Promise<void> => {
        const player = await this.playerService.getPlayerByMLEID(job.data.mleid, ["team"]);
        const isFranchiseStaff = await this.franchiseStaffService.isFranchiseStaff(player);
        if (player.suspended) {
            if (!isFranchiseStaff) {
                await this.playerService.updatePlayer({ team: "FA", suspended: false, role: Role.NONE }, player.id);
                await this.logService.log(
                    `<@${player.discordId}> (${player.name}) is no longer an RFA!`,
                    "RFA Expiration"
                );
            } else {
                const server = await this.dhs.getMainServer();
                const serverRoles = server.roles.cache;
                if (!serverRoles) throw new Error(`No roles found in server with id=${server.id}`);
                const role = serverRoles.find(role => role.name.toLowerCase() === "restricted fa");
                if (!role) throw new Error(`Couldn't find Restricted FA role in server with id=${server.id}`);

                await this.playerService.updatePlayer({ suspended: false, role: Role.NONE }, player.id);
                await this.logService.log(
                    `<@${player.discordId}> (${player.name}) is no longer suspended!`,
                    "Suspended Expiration"
                );
                const member = await server.members.fetch(player.discordId);
                member.roles.remove(role);
            }
        }
    };

    jobType() {
        return Jobs.RFA;
    }

    constructor() {
        super();
    }
}

const _RFAWorker = new RFAWorker();
export { _RFAWorker as RFAWorker };
