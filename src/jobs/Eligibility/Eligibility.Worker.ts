import {Job} from "bullmq";
import {BaseWorker, Jobs} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {IEligibilityService} from "../../services/Eligibility/EligibilityService";
import {IScrimService} from "../../services/Scrim/ScrimService";
import {IEligibilityDataService} from "../../services/Eligibility/EligibilityDataService";

class EligibilityWorker extends BaseWorker {
    @lazyInject(TYPES.EligibilityService) es: IEligibilityService;
    @lazyInject(TYPES.EligibilityDataService) eds: IEligibilityDataService;
    @lazyInject(TYPES.ScrimService) ss: IScrimService;

    constructor() {
        super();
    }

    readonly handler = async (job: Job): Promise<void> => {
        const scrim = await this.ss.getScrimById(job.data.dbScrimId);
        for (const player of await this.ss.getPlayersFromScrim(scrim.id)) {
            if(await this.eds.getEligibilityDataByScrimIdAndPlayer(player.id,scrim.id)){
                continue;
            }
            await this.eds.createEligibilityData({
                player: player.id,
                scrim: scrim.id,
                scrimPoints: await this.es.getModifiedScrimPoints(scrim.id, player.id)
            });
        }
    }

    jobType(): Jobs {
        return Jobs.ELIGIBILITY;
    }
}

const _EligibilityWorker = new EligibilityWorker();
export {_EligibilityWorker as EligibilityWorker};
