import "reflect-metadata";
import { initInversify } from "./services/inversify.config";
import cluster from "cluster";
import { TYPES } from "./services/types";
import { ILogService } from "./services/Log/LogService";

async function start() {
    if (cluster.isMaster) {
        cluster.fork();
        return;
    } else {
        const container = await initInversify(true);
        const logService = container.get<ILogService>(TYPES.LogService);
        const workers = await import("./jobs/Workers");
        await logService.log(JSON.stringify({ available_workers: Object.keys(workers) }) + "\n ~Listening for jobs~");
    }
}

start();
