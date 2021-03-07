import {ScheduledQueue} from "../helpers/Queue";
import {Jobs} from "../helpers/Jobs";

export const ReportCardQueue = new ScheduledQueue(Jobs.REPORT_CARD);