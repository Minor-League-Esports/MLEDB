import "reflect-metadata";
import {initInversify} from "./services/inversify.config";
import cluster from "cluster";

async function start() {
    if (cluster.isMaster) {
        console.log("Spawning cluster process...");
        cluster.fork();
        return;
    } else {
        await initInversify(true);
        const workers = await import("./jobs/Workers");
        console.log(workers);
        console.log("~Listening for jobs~");
    }
}

start();