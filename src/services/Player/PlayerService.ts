import {MikroORM} from "@mikro-orm/core";
import {Player, PlayerCore} from "../../models/db/Player/Player.type";
import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {PlayerInput, PlayerQuery} from "../../models/db/Player/Player.inputs";
import {PubSubEngine} from "graphql-subscriptions";
import {Platform} from "../../models/db/Enums/Platform";
import {OrgTeam} from "../../models/db/Enums/OrgTeam";
import {PlayerAccount} from "../../models/db/PlayerAccount/PlayerAccount.type";
import {Populate} from "@mikro-orm/core/typings";
import {PlayerToOrg} from "../../models/db/PlayerToOrg/PlayerToOrg.type";


export interface IPlayerService {
    getPlayerByMLEID(mleid: number, populate?: Populate<Player>): Promise<Player>;

    getPlayerByDiscordId(discordId: string, populate?: Populate<Player>): Promise<Player>;

    getPlayerById(id: number, populate?: Populate<Player>): Promise<Player>;

    getPlayerByName(name: string, populate?: Populate<Player>): Promise<Player>;

    getPlayers(q: PlayerQuery, populate?: Populate<Player>): Promise<Array<Player>>;

    createPlayer(data: PlayerInput): Promise<Player>;

    updatePlayer(data: PlayerInput, id: number, pubSub?: PubSubEngine): Promise<Player>;

    getPreferredPlatform(data: Player | PlayerCore): Promise<Platform>;

    getOrgTeams(player: Player): Promise<Array<OrgTeam>>;

    getPlayersByOrgTeam(orgTeam: OrgTeam): Promise<Array<Player>>;

    getPlayerAccountsByPlatform(player: Player, platform?:Platform): Promise<Array<PlayerAccount>>

    getAllPlayers(): Promise<Array<Player>>;

}

@injectable()
export class PlayerService implements IPlayerService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerById(id: number, populate = false): Promise<Player> {
        return this.orm.em.findOneOrFail(Player, {id}, {populate});
    }

    async getPlayers(q: PlayerQuery, populate = false): Promise<Array<Player>> {
        return this.orm.em.find(Player, Object.assign(q), {populate});
    }

    async createPlayer(data: PlayerInput): Promise<Player> {
        const player = new Player(data);
        await this.orm.em.persistAndFlush([player]);
        return player;
    }

    async updatePlayer(data: PlayerInput, id: number): Promise<Player> {
        let player = await this.orm.em.findOneOrFail(Player, {id});
        player = Object.assign(player, data);
        await this.orm.em.persistAndFlush([player]);
        return player;
    }

    async getPlayerByMLEID(mleid: number, populate = false): Promise<Player> {
        return await this.orm.em.findOneOrFail(Player, {mleid}, {populate});
    }

    async getPlayerByDiscordId(discordId: string, populate = false): Promise<Player> {
        return await this.orm.em.findOneOrFail(Player, {discordId}, {populate});
    }

    async getPlayerByName(name: string, populate = false): Promise<Player> {
        return await this.orm.em.findOneOrFail(Player, {name}, {populate});
    }

    async getAllPlayers(): Promise<Array<Player>> {
        return await this.orm.em.find(Player, {}, {populate: true});
    }

    async getPreferredPlatform(data: Player | PlayerCore): Promise<Platform> {
        if (data.preferredPlatform === null) {
            if (data.hasOwnProperty("accounts")) {
                const accounts = (data as Player).accounts.getItems();
                if (accounts.length) {
                    return accounts[0].platform as Platform;
                }
            }
            return Platform.UNKNOWN;
        } else {
            return data.preferredPlatform as Platform;
        }
    }

    async getOrgTeams(player: Player): Promise<Array<OrgTeam>> {
        if (player.orgTeams.isInitialized(true)) {
            return player.orgTeams.getItems().map(otp => otp.orgTeam);
        } else {
            return (await player.orgTeams.loadItems()).map(otp => otp.orgTeam);
        }
    }

    async getPlayersByOrgTeam(orgTeam: OrgTeam): Promise<Array<Player>> {
        const playerToOrgs: PlayerToOrg[] = await this.orm.em.find(PlayerToOrg, {orgTeam}, {populate: ["player"]});
        return playerToOrgs.map(pto => pto.player);
    }

    async getPlayerAccountsByPlatform(player: Player, platform?:Platform): Promise<Array<PlayerAccount>>{
        if(platform){
            return player.accounts.getItems().filter(p => p.platform.toLowerCase() === platform.toLowerCase());
        } else{
            return player.accounts.getItems();
        }
    }

}