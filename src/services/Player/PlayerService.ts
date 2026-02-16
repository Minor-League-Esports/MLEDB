import {EntityData, FilterQuery, MikroORM} from "@mikro-orm/core";
import {Player, PlayerCore} from "../../models/db/Player/Player.type";
import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {PlayerInput} from "../../models/db/Player/Player.inputs";
import {PubSubEngine} from "graphql-subscriptions";
import {Platform} from "../../models/db/Enums/Platform";
import {OrgTeam} from "../../models/db/Enums/OrgTeam";
import {PlayerAccount} from "../../models/db/PlayerAccount/PlayerAccount.type";
import {Populate} from "@mikro-orm/core/typings";
import {PlayerToOrg} from "../../models/db/PlayerToOrg/PlayerToOrg.type";
import {GuildMember, User} from "discord.js";
import {EntityManager} from "@mikro-orm/postgresql";
import {League} from "../../models/db/Enums/League";
import {PlayerHistory} from "../../models/db/PlayerHistory/PlayerHistory.type";

export type PlayerResolvable = Player | string | number | GuildMember | User;

export interface IPlayerService {
    getPlayerByMLEID(mleid: number, populate?: Populate<Player>): Promise<Player>;

    getPlayerByDiscordId(discordId: string, populate?: Populate<Player>): Promise<Player>;

    getPlayerById(id: number, populate?: Populate<Player>): Promise<Player>;

    getPlayerByName(name: string, populate?: Populate<Player>): Promise<Player>;

    getPlayers(q: FilterQuery<Player>, populate?: Populate<Player>): Promise<Array<Player>>;

    createPlayer(data: PlayerInput): Promise<Player>;

    updatePlayer(data: EntityData<Player>, id: number, pubSub?: PubSubEngine): Promise<Player>;

    getPreferredPlatform(data: Player | PlayerCore): Promise<Platform>;

    getOrgTeams(player: Player): Promise<Array<OrgTeam>>;

    getPlayersByOrgTeam(orgTeam: OrgTeam): Promise<Array<Player>>;

    getPlayerAccountsByPlatform(player: Player, platform?: Platform): Promise<Array<PlayerAccount>>

    getAllPlayers(populate?: Populate<Player>): Promise<Array<Player>>;

    isPcPlayer(player: Player): Promise<boolean>;

    resolvePlayer(data: PlayerResolvable, populate?: Populate<Player>): Promise<Player | undefined>;

    getSuspensionsForPlayerInInterval(p: PlayerResolvable, begin: Date, end?: Date): Promise<{ from: Date, to: Date }[]>;

    wasPlayerPremierLeagueInInterval(p: PlayerResolvable, begin: Date, end?: Date): Promise<boolean>;

    getSprocketPlayerID(p: PlayerResolvable): Promise<number>;
}

@injectable()
export class PlayerService implements IPlayerService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getPlayerById(id: number, populate = false): Promise<Player> {
        return this.orm.em.findOneOrFail(Player, {id}, {populate});
    }

    async getPlayers(q: FilterQuery<Player>, populate = false): Promise<Array<Player>> {
        return this.orm.em.find(Player, q, {populate});
    }

    async createPlayer(data: PlayerInput): Promise<Player> {
        const player = new Player(data);
        await this.orm.em.persistAndFlush([player]);
        return player;
    }

    async updatePlayer(data: EntityData<Player>, id: number): Promise<Player> {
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

    async getPlayerAccountsByPlatform(player: Player, platform?: Platform): Promise<Array<PlayerAccount>> {
        if (platform) {
            return player.accounts.getItems().filter(p => p.platform.toLowerCase() === platform.toLowerCase());
        } else {
            return player.accounts.getItems();
        }
    }

    async isPcPlayer(player: Player): Promise<boolean> {
        if (!player.accounts.isInitialized()) {
            await player.accounts.init();
        }
        return Boolean(player.accounts.getItems().find(a => a.platform === Platform.STEAM || a.platform === Platform.EPIC));
    }

    async resolvePlayer(data: PlayerResolvable, populate = false): Promise<Player | undefined> {
        // Players are Players
        if (data instanceof Player) {
            return data;
        }

        if (data instanceof GuildMember || data instanceof User) {
            try {
                return await this.getPlayerByDiscordId(data.id);
            } catch {
                // don't care about this error
            }
        }

        // Name, tracker link? 
        if (isNaN(Number(data)) && typeof data === "string") {
            if (data.startsWith("id_")){
                try{
                    return await this.getPlayerByDiscordId(data.substr(3));
                }catch{
                    // proooooobably don't care about this error
                }
            }
            try {
                return await this.getPlayerByName(data, populate);
            } catch {
                // don't care about this error
            }
        }

        // MLEID, Discord ID? 
        if (!isNaN(Number(data))) {
            try {
                return await this.getPlayerByMLEID(data as number);
            } catch {
                // don't care about this error
            }
            try {
                return await this.getPlayerByDiscordId(data.toString());
            } catch {
                // don't care about this error
            }
        }
    }

    async getSuspensionsForPlayerInInterval(p: PlayerResolvable, begin: Date, end: Date = new Date()): Promise<{ from: Date, to: Date }[]> {
        const player = await this.resolvePlayer(p);
        if (!player) throw new Error("Could not identify player!");
        const query = `
WITH PLAYER_HISTORIES AS (SELECT row_number() OVER (ORDER BY timestamp) AS i, timestamp, suspended, mleid
                          from PLAYER_HISTORY
                          WHERE MLEID = ${player.mleid} AND created_at BETWEEN '${begin.toISOString()}' AND '${end.toISOString()}'
                          ORDER BY timestamp
    )
SELECT beginSuspension.timestamp AS "From",
       beginSuspension.i         AS "FromIndex",
       COALESCE(endSuspension.timestamp, CURRENT_TIMESTAMP)   AS "To",
       endSuspension.i           AS "ToIndex"

FROM PLAYER_HISTORIES preSuspension
         INNER JOIN PLAYER_HISTORIES beginSuspension ON beginSuspension.i = preSuspension.i + 1
         LEFT JOIN PLAYER_HISTORIES endSuspension
                   ON endSuspension.i > beginSuspension.i
                       AND endSuspension.suspended = false
                       AND endSuspension.i = (SELECT MIN(i)
                                              FROM PLAYER_HISTORIES iPH
                                              WHERE iPH.i > beginSuspension.i AND iPH.suspended = false)

WHERE preSuspension.suspended = false
  AND beginSuspension.suspended = true;
`;
        const result: EntityData<{ from: Date, to: Date }> = await (this.orm.em as EntityManager).execute(query);
        return result.reduce((c: { from: Date, to: Date }[], v: any) => [...c, {
            from: v["From"],
            to: v["To"]
        }], [] as { from: Date, to: Date }[]) ;
    }

    async wasPlayerPremierLeagueInInterval(p: PlayerResolvable, begin: Date, end?: Date): Promise<boolean> {
        const player = await this.resolvePlayer(p);
        if(!player) throw new Error("Could not resolve player!");
        if(!end) {
            if(player.league === League.PREMIER) return true;
            end = new Date();
        }

        const histories = await this.orm.em.find(PlayerHistory, {
            timestamp: {
                $gte: begin,
                $lte: end
            }
        });
        return histories.some(h => h.league === League.PREMIER);
    }

    async getSprocketPlayerID(p: PlayerResolvable): Promise<number> {

        const player = await this.resolvePlayer(p);
        if (!player) throw new Error("Could not identify player!");
        const query = `SELECT
                        p.id AS sprocket_player_id
                       FROM sprocket.player p
                            INNER JOIN sprocket.member sm ON sm.id = p."memberId"
                            INNER JOIN sprocket.user_authentication_account uaa ON sm."userId" = uaa."userId"
                            INNER JOIN sprocket.member_profile mp ON p."memberId" = mp."memberId"
                        WHERE uaa."accountId" = ${player.discordId}`;

        const result: EntityData<{sprocket_player_id: number}> = await (this.orm.em as EntityManager).execute(query);

        return result.sprocket_player_id;
    }
}
