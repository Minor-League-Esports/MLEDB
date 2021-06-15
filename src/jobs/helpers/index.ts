import type { Job } from "bullmq";

export * from "./Jobs";
export * from "./Queue";
export * from "./BaseWorker";

export type WorkerFunction = (job: Job) => Promise<void>;
