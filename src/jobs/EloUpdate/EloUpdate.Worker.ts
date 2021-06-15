import { BaseWorker, Jobs } from "../helpers";
import { lazyInject } from "../../services/inversify.config";
import { TYPES } from "../../services/types";
import { IEloDbService } from "../../services/Elo/EloDbService";
import { MikroORM } from "@mikro-orm/core";
import { ILogService } from "../../services/Log/LogService";
import { IEloService } from "../../services/Elo/EloService";
import { Unicode } from "../../models/db/Enums/Unicode";
import { IEloWorkerService } from "../../services/Elo/EloWorkerService";
import { Job } from "bullmq";
import { ISeasonService } from "../../services/Season/SeasonService";
import { IPlayerService } from "../../services/Player/PlayerService";
import { IEligibilityService } from "../../services/Eligibility/EligibilityService";
import addDays from "date-fns/addDays";
import { IRosterLockService } from "../../services/RosterLock/RosterLockService";

class EloUpdateWorker extends BaseWorker {
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.EloWorkerService) ews: IEloWorkerService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.SeasonService) seasonService: ISeasonService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.EligibilityService)
    eligibilityService: IEligibilityService;
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;

    readonly handler = async (job: Job<{ rankdowns: boolean }>): Promise<void> => {
        const rankdowns = job.data.rankdowns ?? true;

        const since = addDays(new Date(), -30);

        const effectiveEloTuples: [number, number][] =
            await this.eloDbService.getEffectiveEloAndPlayerIdForPlayersWithEloInPeriod(since);
        let rankoutPlayerIds: number[] = [];
        // Process rankouts
        if (rankdowns && !(await this.rosterLockService.isRosterLocked())) {
            await this.ls.log(Unicode.HANDS_MUSCLE, "Running Rankouts");
            if (effectiveEloTuples.length) {
                rankoutPlayerIds = await this.ews.processAllRankouts(effectiveEloTuples);
            }
        } else {
            await this.ls.warn(Unicode.WARNING, "Skipping Rankouts!");
        }

        const salaryUpdateTuples = effectiveEloTuples.filter(
            ([playerId]) => !rankoutPlayerIds.some(_playerId => _playerId === playerId)
        );

        await this.ls.log(Unicode.HANDS_MUSCLE, "Updating Salaries");
        await this.ls.log(JSON.stringify(salaryUpdateTuples), "Players getting updated salaries");

        const updatedPlayers = await this.ews.processSalaryUpdates(salaryUpdateTuples);

        const now = new Date();

        const upcommingSeason = await this.seasonService.getUpcomingSeason();

        if (upcommingSeason) {
            //subtract the unix time of current time from season start data then convert difference to days and check if season starts in less than 7 days
            if (
                now.getTime() <= upcommingSeason.startDate.getTime() &&
                (upcommingSeason.startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24) <= 7
            ) {
                //getting all the players currently on a team
                const playersOnTeams = await this.playerService.getPlayers({
                    team: { division: { name: { $ne: "Meta" } } },
                });
                //checking if each player within this subset is eligible, if they aren't then increase their salary by 1
                for (let index = 0; index < playersOnTeams.length; index++) {
                    const player = playersOnTeams[index];
                    const isEligible = await this.eligibilityService.isEligible(player);
                    if (!isEligible) {
                        //if the player is already included in updatedPlayers then modify the object that's already inside the array...
                        //otherwise modify this object and append it to updatedPlayers
                        const indexOfPlayer = updatedPlayers.findIndex(uP => uP.id === player.id);
                        if (indexOfPlayer >= 0) {
                            const updatedPlayer = updatedPlayers[indexOfPlayer];
                            await this.ls.log(
                                `${updatedPlayer.name} is not eligible and will receive a penalty\nold salary: ${
                                    updatedPlayer.salary
                                }\nnew salary: ${updatedPlayer.salary + 1}`
                            );
                            updatedPlayer.salary += 1;
                            updatedPlayers[indexOfPlayer] = updatedPlayer;
                        } else {
                            await this.ls.log(
                                `${player.name} is not eligible and will receive a penalty\nold salary: ${
                                    player.salary
                                }\nnew salary: ${player.salary + 1}`
                            );
                            player.salary += 1;
                            updatedPlayers.push(player);
                        }
                    }
                }
            }
        }

        if (updatedPlayers.length) {
            await this.orm.em.persistAndFlush(updatedPlayers);
        }
    };

    jobType(): Jobs {
        return Jobs.ELO_UPDATE;
    }
}

const _EloUpdateWorker = new EloUpdateWorker();
export { _EloUpdateWorker as EloUpdateWorker };
