import {Job} from "bullmq";
import {BaseWorker, Jobs} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {MikroORM} from "@mikro-orm/core";
import {IEligibilityService} from "../../services/Eligibility/EligibilityService";

class EligibilityWorker extends BaseWorker {
    @lazyInject(TYPES.EligibilityService) es: IEligibilityService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    constructor() {
        super();
    }

    readonly handler = async (job: Job): Promise<void> => {
        const datas = await this.es.createEligibilityDatas(job.data.dbScrimId);
        await this.orm.em.persistAndFlush(datas);
    }

    jobType(): Jobs {
        return Jobs.ELIGIBILITY;
    }
}

const _EligibilityWorker = new EligibilityWorker();
export {_EligibilityWorker as EligibilityWorker};
