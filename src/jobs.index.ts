import "reflect-metadata";
import * as workers from "./jobs/Workers";

console.log(workers);
console.log("~Listening for jobs~");
setInterval(() => {
}, 1 << 30);
