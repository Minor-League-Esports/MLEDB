import { MikroORM } from "@mikro-orm/core";
import { Player } from "../../models/Player/Player.type";
import { Team } from "../../models/Team/Team.type";
import { getORM } from "../../ORMFactory";
import { IPlayerService, PlayerService } from "../Player/PlayerService";

export interface ITeamService {
    getTeamByMLEID(mleid: number): Promise<Team>;
}

export class TeamService implements ITeamService {
    orm: MikroORM;
    playerService: IPlayerService;

    constructor() {
        // TODO: Investigate the race condition that this might cause...
        (async () => {
            this.orm = await getORM();
        })()

        this.playerService = new PlayerService();
    }

    async getTeamByMLEID(mleid: number): Promise<Team> {
        const player = await this.playerService.getPlayerByMLEID(mleid);
        return player.team;
    }

    async getTeamByDiscordId(discordId: string): Promise<Team> {
        const player = await this.playerService.getPlayerByDiscordId(discordId);
        return player.team;
    }
}
