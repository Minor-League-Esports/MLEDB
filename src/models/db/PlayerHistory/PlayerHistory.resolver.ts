import { Arg, Query, Resolver } from "type-graphql";
import { PlayerHistory } from "./PlayerHistory.type";
import { PlayerHistoryQuery } from "./PlayerHistory.inputs";
import { PlayerCoreResolver } from "../Player/Player.resolver";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerHistoryService } from "../../../services/PlayerHistory/PlayerHistoryService";
import { TYPES } from "../../../services/types";

@Resolver(() => PlayerHistory)
export class PlayerHistoryResolver extends PlayerCoreResolver {
    @lazyInject(TYPES.PlayerHistoryService)
    playerHistoryService: IPlayerHistoryService;

    @Query(() => [PlayerHistory])
    async playerHistories(@Arg("q") q: PlayerHistoryQuery): Promise<Array<PlayerHistory>> {
        return this.playerHistoryService.getPlayerHistories(q, true);
    }
}
