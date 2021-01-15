import {Player} from "../../models/db/Player/Player.type";
import {Jobs, Worker} from "../helpers";


class WaiversWorker extends Worker {
    constructor() {
        super();
    }

    readonly handler = async (): Promise<void> => {
        console.log("Evaluating waivers...");
        const players = await this.orm.em.find(Player, {team: "Waivers"} as any);
        for (let player of players) {
            player = Object.assign(player, {team: "FA"});
            console.log(`${player.name} is now a FA!`);
        }
        await this.orm.em.persistAndFlush(players);
    }

    jobType() {
        return Jobs.WAIVERS;
    }
}


export const WaiverWorker = new WaiversWorker();