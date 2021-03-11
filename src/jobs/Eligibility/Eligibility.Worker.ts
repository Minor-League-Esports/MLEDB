import {Job} from "bullmq";
import {BaseWorker, Jobs} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {MikroORM} from "@mikro-orm/core";

class EligibilityWorker extends BaseWorker {
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    constructor() {
        super();
    }

    readonly handler = async (job: Job): Promise<void> => {
        console.log(job);
    }

    jobType(): Jobs {
        return Jobs.ELIGIBILITY;
    }
}

const _EligibilityWorker = new EligibilityWorker();
export {_EligibilityWorker as EligibilityWorker};
