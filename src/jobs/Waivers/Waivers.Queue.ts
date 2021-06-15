import { ScheduledQueue } from "../helpers";
import { Jobs } from "../helpers";

export const WaiverQueue = new ScheduledQueue(Jobs.WAIVERS);

// WaiverQueue.queue.add("waiver", {}, {repeat: {cron: "0 16 * * 4"}});
