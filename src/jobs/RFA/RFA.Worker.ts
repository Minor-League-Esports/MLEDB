import {Job} from "bullmq";
import {Worker} from "../helpers/Worker";
import {Jobs} from "../helpers/Jobs";

async function handleRFA(job: Job) {
    console.log(job);
}
export const RFAWorker = new Worker(Jobs.RFA, handleRFA);