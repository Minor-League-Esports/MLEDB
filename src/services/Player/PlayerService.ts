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

    getSuspensionsForPlayerInInterval(p: PlayerResolvable, begin: Date, end?: Date): Promise<{ from: Date, to: Date }[]>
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
                return await this.getPlayerByDiscordId(data as string);
            } catch {
                // don't care about this error
            }
        }
    }

    async getSuspensionsForPlayerInInterval(p: PlayerResolvable, begin: Date, end: Date = new Date()): Promise<{ from: Date, to: Date }[]> {
        const player = await this.resolvePlayer(p);
        if (!player) throw new Error("Could not identify player!");
        const query = `
SELECT PH.timestamp AS "from", COALESCE(PH2.timestamp, CURRENT_TIMESTAMP) AS "to"
FROM PLAYER_HISTORY PH
         LEFT JOIN PLAYER_HISTORY PH2 ON PH2.HISTORY_ID IN (SELECT HISTORY_ID
                                                             FROM PLAYER_HISTORY PH3
                                                             WHERE PH3.mleid = PH.mleid
                                                               AND ph3.timestamp > ph.timestamp
                                                               AND ph3.suspended != true
                                                             ORDER BY PH3.CREATED_AT
                                                             LIMIT 1)
WHERE ph.SUSPENDED = TRUE AND ph.MLEID = ${player.mleid} AND ph.created_at > ${begin} AND ph.created_at < ${end}
ORDER BY PH2.CREATED_AT`;
        const result: EntityData<{ from: Date, to: Date }> = await (this.orm.em as EntityManager).execute(query);
        return result.reduce((c: { from: Date, to: Date }[], v: any) => [...c, {
            from: v["from"],
            to: v["to"]
        }], [] as { from: Date, to: Date }[]) ;
    }
}