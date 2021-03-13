import {BaseWorker, Jobs} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {IEloDbService} from "../../services/Elo/EloDbService";
import {IPlayerService} from "../../services/Player/PlayerService";
import {MikroORM} from "@mikro-orm/core";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {IEloService} from "../../services/Elo/EloService";

export class EligibilityWorker extends BaseWorker {
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;

    readonly handler = async (): Promise<void> => {
        const players = await this.playerService.getAllPlayers();
        for(const player of players) {
            try {
                const {min, max} = await this.eloDbService.getMinMaxEloDataForPlayer(player.id);
                if (max.elo >= 1700) {
                    await this.eloService.processRankUp(player.id);
                } else if (min.elo < 1300) {
                    await this.eloService.processRankDown(player.id);
                }
            } catch (e) {
                await this.dls.reportException(e, `Error processing Elo for ${player.id}`);
            }
        }
    };

    jobType = (): Jobs => Jobs.ELO_UPDATE;

}