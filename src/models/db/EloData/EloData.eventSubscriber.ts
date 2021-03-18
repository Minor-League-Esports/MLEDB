import {EntityName, EventArgs, EventSubscriber, MikroORM, RequestContext, Subscriber} from "@mikro-orm/core";
import {EloData} from "./EloData.type";
import {lazyInject} from "../../../services/inversify.config";
import {IEloService} from "../../../services/Elo/EloService";
import {TYPES} from "../../../services/types";
import {IPlayerService} from "../../../services/Player/PlayerService";

@Subscriber()
export class EloDataEventSubscriber implements EventSubscriber<EloData> {
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    getSubscribedEntities(): EntityName<EloData>[] {
        return [EloData];
    }

    async beforeCreate(data: EventArgs<EloData>): Promise<void> {
        // We have a new leaf node
        // RequestContext.create(this.orm.em, async () => {
        //     if(!data.entity.nextNode) {
        //         const player = await this.playerService.getPlayerById(data.entity.player.id, false);
        //         const newSalary = this.eloService.getSalaryByEloAndLeague(data.entity.elo, player.league);
        //         if(player.salary !== newSalary) {
        //             player.salary = newSalary;
        //             await this.orm.em.persistAndFlush(player);
        //         }
        //     }
        // });
    }
}
