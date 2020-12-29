import { Job, Worker } from "bullmq";
import { inject, injectable } from "inversify";
import { getRedis } from "../../factories/IORedisFactory";
import { Platform } from "../../models/db/Enums/Platform";
import { ISalaryCheckService } from "../../services/SalaryCheck/SalaryCheckService";
import { TYPES } from "../../services/types";

export interface ISalaryCheck {
    run(job: Job): Promise<void>;
}

@injectable()
export class SalaryCheck implements ISalaryCheck {
    @inject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;

    /**
     * For each eligible platform, 
     * get all PlayerAccounts in arrays of 100,
     * then ping Psyonix for each group.
     */
    async run() {
        console.log("Running salaries...");
        for (let platform of [Platform.STEAM, Platform.PS4, Platform.XBOX]) {
            const accountsArrays = await this.salaryCheckService.getSplitAccounts(platform);
            for (let array of accountsArrays) {
                this.salaryCheckService.ping(platform, array);
            }
        }
    }
}

async function run(job: Job) {
    const s = new SalaryCheck();
    s.run();
}

export const SalaryCheckWorker = new Worker("psyonix", run, { connection: getRedis() });

SalaryCheckWorker.on("waiting", async (job: Job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
});