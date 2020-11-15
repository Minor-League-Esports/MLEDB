import {Arg, Query, Resolver} from "type-graphql";
import {PlayerHistory} from "./PlayerHistory.type";
import {PlayerHistoryQuery} from "./PlayerHistory.inputs";
import {PlayerCoreResolver} from "../Player/Player.resolver";
import {getORM} from "../../ORMFactory";


@Resolver(of => PlayerHistory)
export class PlayerHistoryResolver extends PlayerCoreResolver {
    @Query(()=> [PlayerHistory])
    async playerHistories(@Arg("q") q: PlayerHistoryQuery){
        return await (await getORM()).em.find(PlayerHistory, q as any, {populate: true})
    }
}