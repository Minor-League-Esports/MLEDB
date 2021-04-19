import {Player} from "../../models/db/Player/Player.type";
import {Jobs, BaseWorker} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {ILogService} from "../../services/Log/LogService";


class WaiversWorker extends BaseWorker {
    @lazyInject(TYPES.LogService) ls: ILogService;
    constructor() {
        super();
    }

    readonly handler = async (): Promise<void> => {
        await this.ls.log("Evaluating waivers...");
        const players = await this.orm.em.find(Player, {team: "Waivers"} as any);
        for (let player of players) {
            player = Object.assign(player, {team: "FA"});
            await this.ls.log(`${player.name} is now a FA!`);
        }
        await this.orm.em.persistAndFlush(players);
    }

    jobType() {
        return Jobs.WAIVERS;
    }
}


export const WaiverWorker = new WaiversWorker();