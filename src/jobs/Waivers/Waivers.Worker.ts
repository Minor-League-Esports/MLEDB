import {Job, Worker} from "bullmq";
import {Player} from "../../models/Player/Player.type";
import {getORM} from "../../ORMFactory";

export const WaiverWorker = new Worker("waiver", handleWaiver);

WaiverWorker.on("waiting", async (job: Job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
})

async function handleWaiver(job: Job){
    await job.log("Gotta say something!");
    const orm = await getORM();
    let players = await orm.em.find(Player, {team: "Waivers"} as any)
    for(let player of players){
        player = Object.assign(player, {team: "FA"});
        console.log(`${player.name} is now a FA!`);
    }
    await orm.em.persistAndFlush(players);
}