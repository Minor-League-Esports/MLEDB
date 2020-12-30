import { Job, Worker } from "bullmq";
import { inject } from "inversify";
import { getRedis } from "../../factories/IORedisFactory";
import { Platform } from "../../models/db/Enums/Platform";
import { ISalaryCheckService } from "../../services/SalaryCheck/SalaryCheckService";
import { TYPES } from "../../services/types";

interface ISalaryCheck {
    run(): Promise<void>;
}

class SalaryCheck implements ISalaryCheck {
    @inject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;

    async run() {
        console.log("Running salaries...");
        for (let platform of [Platform.STEAM, Platform.PS4, Platform.XBOX]) {
            const accountsArrays = await this.salaryCheckService.getPlatformAccounts(platform);
            for (let array of accountsArrays) {
                this.salaryCheckService.pingWithSplitOnFail(platform, array);
            }
        }
    }
}

async function run() {
    const s = new SalaryCheck();
    s.run();
}

export const SalaryCheckWorker = new Worker("salarycheck", run, { connection: getRedis() });

SalaryCheckWorker.on("waiting", async (job: Job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
});