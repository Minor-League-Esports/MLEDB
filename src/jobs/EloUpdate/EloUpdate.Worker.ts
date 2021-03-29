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
        const effectiveEloTuples: [number,number][] = await this.eloDbService.getEffectiveEloAndPlayerIdForPlayersWithEloInTheLastWeek();
        let rankoutPlayerIds: number[] = [];
        // Process rankouts
        if(rankdowns) {
            this.dls.log(Unicode.HANDS_MUSCLE, "Running Rankouts");
            if(effectiveEloTuples.length) {
                rankoutPlayerIds = await this.ews.processAllRankouts(effectiveEloTuples);
            }
        } else {
            this.dls.warn(Unicode.WARNING, "Skipping Rankouts!");
        }

        const salaryUpdateTuples = effectiveEloTuples.filter(
            ([playerId]) =>
                !rankoutPlayerIds.some((_playerId) =>
                    _playerId === playerId
                )
        );

        await this.dls.log(Unicode.HANDS_MUSCLE, "Updating Salaries");
        await this.dls.log(JSON.stringify(salaryUpdateTuples), "Players getting updated salaries");

        const updatedPlayers = await this.ews.processSalaryUpdates(salaryUpdateTuples);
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