import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Player} from "./Player.type";
import {PlayerInput, PlayerQuery} from "./Player.inputs";
import {orm} from "../../index";
import {League} from "../Enums/League";

@Resolver(of => Player)
export class PlayerResolver {

    // Return all instances of Player
    @Query(() => [Player])
    async allPlayers() {
        const output = await orm.em.find(Player, {}, {populate:true});
        return output;
    }

    @Query(() => Player)
    async player(@Arg("id") id: number){
        return await orm.em.findOneOrFail(Player, {id}, {populate: true});
    }

    @Query(()=> [Player])
    async players(@Arg("q") q: PlayerQuery){
        return await orm.em.find(Player, Object.assign(q), {populate: true})
    }

    @Mutation(() => Player)
    async createPlayer(@Arg("data") data: PlayerInput) {
        const player = new Player(data);
        await orm.em.persistAndFlush([player]);
        return player;
    }

    @Mutation(() => Player)
    async updatePlayer(@Arg("data") data: PlayerInput, @Arg("id") id: number){
        let player = await orm.em.findOneOrFail(Player, {id});
        player = Object.assign(player, data);
        await orm.em.persistAndFlush([player]);
        return player;
    }
}