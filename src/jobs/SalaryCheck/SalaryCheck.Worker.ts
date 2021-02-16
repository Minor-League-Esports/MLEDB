import { Job, Worker } from "bullmq";
import { inject } from "inversify";
import { getRedis } from "../../factories/IORedisFactory";
import { ISalaryCheckService } from "../../services/SalaryCheck/SalaryCheckService";
import { TYPES } from "../../services/types";

interface ISalaryCheck {
    run(): Promise<void>;
}

class SalaryCheck implements ISalaryCheck {
    @inject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;

    async run() {
        console.log("Running salaries...");
        this.salaryCheckService.pingAllValidPlatforms();
    }
}

// TODO: talk with Soviet about BaseWorker / Queue refactoring
async function run() {
    const s = new SalaryCheck();
    s.run();
}

export const SalaryCheckWorker = new Worker("salarycheck", run, { connection: getRedis() });

SalaryCheckWorker.on("waiting", async (job: Job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
});