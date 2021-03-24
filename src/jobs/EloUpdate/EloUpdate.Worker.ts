import {BaseWorker, Jobs} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {IEloDbService} from "../../services/Elo/EloDbService";
import {MikroORM} from "@mikro-orm/core";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {IEloService} from "../../services/Elo/EloService";
import {Unicode} from "../../models/db/Enums/Unicode";
import {IEloWorkerService} from "../../services/Elo/EloWorkerService";
import {Job} from "bullmq";

class EloUpdateWorker extends BaseWorker {
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.EloWorkerService) ews: IEloWorkerService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    readonly handler = async (job: Job<{rankdowns: boolean}>): Promise<void> => {
        const rankdowns = job.data.rankdowns ?? true;
        // Process rankouts
        let rankoutPlayerIds: number[] = [];
        if(rankdowns) {
            rankoutPlayerIds = await this.eloDbService.getRankOutEligiblePlayerIds();
            this.dls.log(Unicode.HANDS_MUSCLE, "Running Rankouts");
            if(rankoutPlayerIds.length) {
                await this.ews.processAllRankouts(rankoutPlayerIds);
            }
        } else {
            this.dls.warn(Unicode.WARNING, "Skipping Rankouts!");
        }

        const salaryUpdatePlayerIds = await this.eloDbService.getMaxEloAndPlayerIdForPlayersWithEloInTheLastWeek();
        await this.dls.log(Unicode.HANDS_MUSCLE, "Updating Salaries");
        await this.dls.log(JSON.stringify(salaryUpdatePlayerIds), "Players getting updated salaries");

        const updatedPlayers = await this.ews.processSalaryUpdates(salaryUpdatePlayerIds, rankoutPlayerIds);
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