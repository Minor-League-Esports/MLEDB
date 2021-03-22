import {Jobs, ScheduledQueue} from "../helpers";

export const EloUpdate = new ScheduledQueue(Jobs.ELO_UPDATE);
if(process.env.PRODUCTION) {
    EloUpdate.queue.add("repeatable", {}, {repeat: {cron: "0 12 * * 1"}});
}