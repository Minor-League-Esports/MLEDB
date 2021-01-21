import type {Job} from "bullmq";

export * from "./Jobs";
export * from "./Queue";
export * from "./Worker";


export type WorkerFunction = (job: Job) => Promise<void>;