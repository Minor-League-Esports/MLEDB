import {BaseWorker, Jobs} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {IEloDbService} from "../../services/Elo/EloDbService";
import {IPlayerService} from "../../services/Player/PlayerService";
import {MikroORM} from "@mikro-orm/core";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {IEloService} from "../../services/Elo/EloService";
import {ILeagueService} from "../../services/League/LeagueService";
import {Unicode} from "../../models/db/Enums/Unicode";
import {League} from "../../models/db/Enums/League";
import {Client} from "@typeit/discord";
import {IDiscordEmbedService} from "../../services/DiscordEmbedService/DiscordEmbedService";
import {IEloWorkerService} from "../../services/Elo/EloWorkerService";

class EloUpdateWorker extends BaseWorker {
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.EloWorkerService) ews: IEloWorkerService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    readonly handler = async (): Promise<void> => {
        // Process rankouts
        const rankoutPlayerIds = await this.eloDbService.getRankOutEligiblePlayerIds();
        this.dls.log(Unicode.HANDS_MUSCLE, "Running Rankouts");
        if(rankoutPlayerIds.length) {
            await this.ews.processAllRankouts(rankoutPlayerIds);
        }
        const salaryUpdatePlayerIds = await this.eloDbService.getMaxEloAndPlayerIdForPlayersWithEloInTheLastWeek();

        const updatedPlayers = await this.ews.processSalaryUpdates(salaryUpdatePlayerIds);
        console.log(updatedPlayers);
        if(updatedPlayers.length) {
            await this.orm.em.persistAndFlush(updatedPlayers);
        }
    };

    jobType(): Jobs {
        return Jobs.ELO_UPDATE;
    }

}

const _EloUpdateWorker = new EloUpdateWorker();
export {_EloUpdateWorker as EloUpdateWorker};