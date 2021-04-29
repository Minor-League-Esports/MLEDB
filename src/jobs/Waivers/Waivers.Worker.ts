import {Jobs, BaseWorker} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {ILogService} from "../../services/Log/LogService";
import {IWaiverService} from "../../services/Waiver/WaiverService";


class WaiversWorker extends BaseWorker {
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.WaiverService) ws: IWaiverService;

    constructor() {
        super();
    }

    readonly handler = async (): Promise<void> => {
        await this.ls.log("Posting claims...");

        await this.ls.log("Claims posted.");


        await this.ls.log("Evaluating waivers...");
        await this.ws.processWaivers();
        await this.ls.log("Waivers complete.");
    }

    jobType() {
        return Jobs.WAIVERS;
    }
}


export const WaiverWorker = new WaiversWorker();