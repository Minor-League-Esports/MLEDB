import {MikroORM} from "@mikro-orm/core";
import {Subscribers} from "./models/EventSubscribers";

let orm: MikroORM;


export async function getORM(): Promise<MikroORM>{
    if(orm) return orm;
    orm = await MikroORM.init({
        entities: ["./src/models/**/*.type.ts", "./src/models/**/*.core.ts"],
        type: "sqlite",
        dbName: "./db.sqlite",
        subscribers: Subscribers,
        pool: {
            max: 2,
            maxWaitingClients: 4
        },
        debug: Boolean(process.env.DEV)
    });
    return orm;
}