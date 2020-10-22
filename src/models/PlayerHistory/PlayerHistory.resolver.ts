import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {PlayerHistory} from "./PlayerHistory.type";
import {PlayerHistoryInput, PlayerHistoryQuery} from "./PlayerHistory.inputs";
import {orm} from "../../index";
import {PlayerCoreResolver} from "../Player/Player.resolver";



@Resolver(of => PlayerHistory)
export class PlayerHistoryResolver extends PlayerCoreResolver {
    @Query(()=> [PlayerHistory])
    async playerHistories(@Arg("q") q: PlayerHistoryQuery){
        return await orm.em.find(PlayerHistory, q as any, {populate: true})
    }
}