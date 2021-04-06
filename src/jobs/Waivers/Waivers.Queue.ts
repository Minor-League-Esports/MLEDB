import {ScheduledQueue} from "../helpers/Queue";
import {Jobs} from "../helpers/Jobs";

export const WaiverQueue = new ScheduledQueue(Jobs.WAIVERS);


// WaiverQueue.queue.add("waiver", {}, {repeat: {cron: "* * * * *"}})
