import {Job} from "bullmq";
import {Player} from "../../models/db/Player/Player.type";
import {getORM} from "../../factories/ORMFactory";
import {Jobs} from "../helpers/Jobs";
import {Worker} from "../helpers/Worker";

async function handleWaiver(job: Job) {
    console.log("Evaluating waivers...");
    const orm = await getORM();
    let players = await orm.em.find(Player, {team: "Waivers"} as any)
    for (let player of players) {
        player = Object.assign(player, {team: "FA"});
        console.log(`${player.name} is now a FA!`);
    }
    await orm.em.persistAndFlush(players);
}

export const WaiverWorker = new Worker(Jobs.WAIVERS, handleWaiver);