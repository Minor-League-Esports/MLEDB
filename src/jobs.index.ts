import "reflect-metadata";
import {initInversify} from "./services/inversify.config";

initInversify(true).then(async () => {
    console.log(await import("./jobs/Workers"));
    console.log("~Listening for jobs~");
    setInterval(() => {
    }, 1 << 30);
});

