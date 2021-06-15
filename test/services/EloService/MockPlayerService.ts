/* eslint-disable @typescript-eslint/no-unused-vars */
import { EntityData, FilterQuery, Populate } from "@mikro-orm/core";
import { injectable } from "inversify";
import { PubSubEngine } from "type-graphql";
import { OrgTeam } from "../../../src/models/db/Enums/OrgTeam";
import { Platform } from "../../../src/models/db/Enums/Platform";
import { PlayerInput } from "../../../src/models/db/Player/Player.inputs";
import { Player, PlayerCore } from "../../../src/models/db/Player/Player.type";
import { PlayerAccount } from "../../../src/models/db/PlayerAccount/PlayerAccount.type";
import { IPlayerService, PlayerResolvable } from "../../../src/services/Player/PlayerService";

@injectable()
export class MockPlayerService implements IPlayerService {
    getPlayerByMLEID(mleid: number, populate?: Populate<Player>): Promise<Player> {
        throw new Error("Function not implemented");
    }

    getPlayerByDiscordId(discordId: string, populate?: Populate<Player>): Promise<Player> {
        throw new Error("Function not implemented");
    }

    getPlayerById(id: number, populate?: Populate<Player>): Promise<Player> {
        throw new Error("Function not implemented");
    }

    getPlayerByName(name: string, populate?: Populate<Player>): Promise<Player> {
        throw new Error("Function not implemented");
    }

    getPlayers(q: FilterQuery<Player>, populate?: Populate<Player>): Promise<Array<Player>> {
        throw new Error("Function not implemented");
    }

    createPlayer(data: PlayerInput): Promise<Player> {
        throw new Error("Function not implemented");
    }

    updatePlayer(data: EntityData<Player>, id: number, pubSub?: PubSubEngine): Promise<Player> {
        throw new Error("Function not implemented");
    }

    getPreferredPlatform(data: Player | PlayerCore): Promise<Platform> {
        throw new Error("Function not implemented");
    }

    getOrgTeams(player: Player): Promise<Array<OrgTeam>> {
        throw new Error("Function not implemented");
    }

    getPlayersByOrgTeam(orgTeam: OrgTeam): Promise<Array<Player>> {
        throw new Error("Function not implemented");
    }

    getPlayerAccountsByPlatform(player: Player, platform?: Platform): Promise<Array<PlayerAccount>> {
        throw new Error("Function not implemented");
    }

    getAllPlayers(populate?: Populate<Player>): Promise<Array<Player>> {
        throw new Error("Function not implemented");
    }

    isPcPlayer(player: Player): Promise<boolean> {
        throw new Error("Function not implemented");
    }

    resolvePlayer(data: PlayerResolvable, populate?: Populate<Player>): Promise<Player | undefined> {
        throw new Error("Function not implemented");
    }
}
