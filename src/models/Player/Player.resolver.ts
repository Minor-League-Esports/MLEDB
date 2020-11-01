import {Arg, FieldResolver, Mutation, PubSub, PubSubEngine, Query, Resolver, Root, Subscription} from "type-graphql";
import {Player, PlayerCore} from "./Player.type";
import {PlayerInput, PlayerQuery} from "./Player.inputs";
import {Platform} from "../Enums/Platform";
import {getORM} from "../../ORMFactory";

@Resolver(of => PlayerCore)
export class PlayerCoreResolver {
    @FieldResolver()
    elo(){
        return Math.random() * 100;
    }


    @FieldResolver()
    preferredPlatform(@Root() player: PlayerCore|Player): Platform {
        if(player.preferredPlatform === null){
            if(player.hasOwnProperty("accounts")){
                const accounts = (player as Player).accounts.getItems();
                if(accounts.length){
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
export class PlayerResolver extends PlayerCoreResolver{
    // Return all instances of Player
    @Query(() => [Player])
    async allPlayers() {
        const output = await (await getORM()).em.find(Player, {}, {populate:true});
        return output;
    }

    @Query(() => Player)
    async player(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(Player, {id}, {populate: true});
    }

    @Query(()=> [Player])
    async players(@Arg("q") q: PlayerQuery){
        return await (await getORM()).em.find(Player, Object.assign(q), {populate: true})
    }

    @Mutation(() => Player)
    async createPlayer(@Arg("data") data: PlayerInput) {
        const player = new Player(data);
        await (await getORM()).em.persistAndFlush([player]);
        return player;
    }

    @Mutation(() => Player)
    async updatePlayer(@Arg("data") data: PlayerInput, @Arg("id") id: number, @PubSub() pubSub: PubSubEngine){
        let player = await (await getORM()).em.findOneOrFail(Player, {id});
        if(data.salary && player.salary !== data.salary){
            await pubSub.publish("SALARY", player);
        }
        player = Object.assign(player, data);

        await (await getORM()).em.persistAndFlush([player]);
        return player;
    }

    @Subscription(()=>Player, {topics: "SALARY"})
    salaryChanges(@Root() player: Player) {
        return player;
    }
}
