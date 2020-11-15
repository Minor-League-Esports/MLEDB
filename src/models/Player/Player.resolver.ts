import {Arg, FieldResolver, Mutation, PubSub, PubSubEngine, Query, Resolver, Root, Subscription} from "type-graphql";
import {Player, PlayerCore} from "./Player.type";
import {PlayerInput, PlayerQuery} from "./Player.inputs";
import {Platform} from "../Enums/Platform";
import {getORM} from "../../ORMFactory";
import {IPlayerService} from "../../services/Player/PlayerService";
import {TYPES} from "../../services/types";
import {lazyInject} from "../../services/inversify.config";

@Resolver(of => PlayerCore)
export class PlayerCoreResolver {
    @FieldResolver()
    elo() {
        return Math.random() * 100;
    }


    @FieldResolver()
    preferredPlatform(@Root() player: PlayerCore | Player): Platform {
        if (player.preferredPlatform === null) {
            if (player.hasOwnProperty("accounts")) {
                const accounts = (player as Player).accounts.getItems();
                if (accounts.length) {
                    return accounts[0].platform as Platform;
                }
            }
            return Platform.UNKNOWN;
        } else {
            return player.preferredPlatform as Platform;
        }
    }

}

@Resolver(of => Player)
export class PlayerResolver extends PlayerCoreResolver {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    // Return all instances of Player
    @Query(() => [Player])
    async allPlayers() {
        const output = await (await getORM()).em.find(Player, {}, {populate: true});
        return output;
    }

    @Query(() => Player)
    async player(@Arg("id") id: number) {
        return this.playerService.getPlayerById(id, true);
    }

    @Query(() => [Player])
    async players(@Arg("q") q: PlayerQuery) {
        return this.playerService.getPlayers(q, true);
    }

    @Mutation(() => Player)
    async createPlayer(@Arg("data") data: PlayerInput) {
        return this.playerService.createPlayer(data);
    }

    @Mutation(() => Player)
    async updatePlayer(@Arg("data") data: PlayerInput, @Arg("id") id: number, @PubSub() pubSub: PubSubEngine) {
        const player = await this.playerService.updatePlayer(data, id, pubSub);
        if (data.salary && player.salary !== data.salary && pubSub) {
            await pubSub.publish("SALARY", player);
        }

        return player;
    }

    @Subscription(() => Player, {topics: "SALARY"})
    salaryChanges(@Root() player: Player) {
        return player;
    }
}
