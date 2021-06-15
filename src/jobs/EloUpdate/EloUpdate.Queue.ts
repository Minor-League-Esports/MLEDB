import { Jobs, ScheduledQueue } from "../helpers";

export const EloUpdateQueue = new ScheduledQueue(Jobs.ELO_UPDATE);
if (process.env.PRODUCTION) {
    EloUpdateQueue.queue.add("repeatable", {}, { repeat: { cron: "0 16 * * 1" } });
}
