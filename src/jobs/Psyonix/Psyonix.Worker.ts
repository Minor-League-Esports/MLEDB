import { Job, Worker } from "bullmq";
import { PlayerAccount } from "../../models/PlayerAccount/PlayerAccount.type";
import { getORM } from "../../ORMFactory";
import { getRedis } from "../../IORedisFactory";

export const PsyonixWorker = new Worker("psyonix", runSalaries, { connection: getRedis() });

PsyonixWorker.on("waiting", async (job: Job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
})

async function runSalaries(job: Job) {
    console.log("Running salaries...");
    const orm = await getORM();
    let accounts = await orm.em.find(PlayerAccount, {} as any);
    for (let account of accounts) {
        
    }
}