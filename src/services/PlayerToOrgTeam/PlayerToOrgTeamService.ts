import { EntityData, MikroORM, Populate } from "@mikro-orm/core";
import { inject, injectable } from "inversify";
import { OrgTeam } from "../../models/db/Enums/OrgTeam";
import { Player } from "../../models/db/Player/Player.type";
import { PlayerToOrgInput } from "../../models/db/PlayerToOrg/PlayerToOrg.inputs";
import { PlayerToOrg } from "../../models/db/PlayerToOrg/PlayerToOrg.type";
import { TYPES } from "../types";

export interface IPlayerToOrgTeamService {
    getPlayerToOrgByID(id: number, populate?: Populate<PlayerToOrg>): Promise<PlayerToOrg | null>;

    getPlayerToOrgByPlayerAndOrg(player: Player, orgTeam: OrgTeam): Promise<PlayerToOrg | null>;

    createPlayerToOrg(data: EntityData<PlayerToOrg>): Promise<PlayerToOrg>;

    updatePlayerToOrg(data: PlayerToOrgInput, id: number): Promise<PlayerToOrg>;

    deletePlayerToOrg(id: number): Promise<PlayerToOrg | null>
}

@injectable()
export class PlayerToOrgTeamService implements IPlayerToOrgTeamService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerToOrgByID(id: number, populate?: Populate<PlayerToOrg>): Promise<PlayerToOrg | null> {
        return this.orm.em.findOneOrFail(PlayerToOrg, {id}, {populate});
    }

    async getPlayerToOrgByPlayerAndOrg(player: Player, orgTeam: OrgTeam, populate?: Populate<PlayerToOrg>): Promise<PlayerToOrg | null>{
        return this.orm.em.findOne<PlayerToOrg>(PlayerToOrg, <any>{orgTeam, player}, {populate});
    }

    async createPlayerToOrg(data: EntityData<PlayerToOrg>): Promise<PlayerToOrg> {
        const playerToOrgTeam = this.orm.em.create(PlayerToOrg, data);
        await this.orm.em.persistAndFlush([playerToOrgTeam]);
        return playerToOrgTeam;
    }
    async updatePlayerToOrg(data: PlayerToOrgInput, id: number): Promise<PlayerToOrg> {
        let playerToOrgTeam = await this.orm.em.findOneOrFail(PlayerToOrg, {id});
        playerToOrgTeam = Object.assign(playerToOrgTeam, data);
        await this.orm.em.persistAndFlush([playerToOrgTeam]);
        return playerToOrgTeam;
    }
    async deletePlayerToOrg(id: number): Promise<PlayerToOrg | null> {
        const playerToOrg = await this.getPlayerToOrgByID(id);
        if (playerToOrg) {
            await this.orm.em.removeAndFlush(playerToOrg); 
        }
        return playerToOrg;
    }

}