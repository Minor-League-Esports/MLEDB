import { Worker } from "bullmq";
import { getRedis } from "../../factories/IORedisFactory";
import { ISalaryCheckService } from "../../services/SalaryCheck/SalaryCheckService";
import { TYPES } from "../../services/types";
import {lazyInject} from "../../services/inversify.config";
import {ILogService} from "../../services/Log/LogService";

interface ISalaryCheck {
    run(): Promise<void>;
}

class SalaryCheck implements ISalaryCheck {
    @lazyInject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    run = async () => {
        // TODO: Temporary Turnoff
        await this.ls.log("Salaries have been disabled");
        return;
        await this.ls.log("Running salaries...");
        this.salaryCheckService.pingAllValidPlatforms();
    };
}

// TODO: talk with Soviet about BaseWorker / Queue refactoring
async function run() {
    const s = new SalaryCheck();
    s.run();
}

export const SalaryCheckWorker = new Worker("salarycheck", run, { connection: getRedis() });
