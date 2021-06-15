import { EntityName, EventArgs, EventSubscriber, Subscriber } from "@mikro-orm/core";
import { PlayerStatsCore } from "./PlayerStatsCore.type";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IPlayerStatsCoreService } from "../../../services/PlayerStats/PlayerStatsCoreService";

@Subscriber()
export class PlayerStatsCoreEventSubscriber implements EventSubscriber<PlayerStatsCore> {
    @lazyInject(TYPES.PlayerStatsCoreService)
    playerStatsCoreService: IPlayerStatsCoreService;

    getSubscribedEntities(): EntityName<PlayerStatsCore>[] {
        return [PlayerStatsCore];
    }

    async beforeUpdate(args: EventArgs<PlayerStatsCore>): Promise<void> {
        args.entity.mvpr = this.playerStatsCoreService.getMVPR(args.entity);
    }
}
