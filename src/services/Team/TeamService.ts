import { MikroORM } from "@mikro-orm/core";
import { Player } from "../../models/Player/Player.type";
import { Team } from "../../models/Team/Team.type";
import { getORM } from "../../ORMFactory";
import { IPlayerService, PlayerService } from "../Player/PlayerService";
import {inject, injectable} from "inversify";
import {TYPES} from "../types";

export interface ITeamService {
    getTeamByMLEID(mleid: number): Promise<Team>;
}

@injectable()
export class TeamService implements ITeamService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    async getTeamByMLEID(mleid: number): Promise<Team> {
        const player = await this.playerService.getPlayerByMLEID(mleid);
        return player.team;
    }

    async getTeamByDiscordId(discordId: string): Promise<Team> {
        const player = await this.playerService.getPlayerByDiscordId(discordId);
        return player.team;
    }
}
