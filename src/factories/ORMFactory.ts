import {MikroORM} from "@mikro-orm/core";
import {Subscribers} from "../models/db/EventSubscribers";
import {RedisCacheAdapter} from "../models/internal/RedisCacheAdapter";

let orm: MikroORM;


export async function getORM(): Promise<MikroORM> {
    if (orm) return orm;
    orm = await MikroORM.init({
        entities: process.env.NODE_ENV === "development"
            ? ["./src/models/**/*.type.ts", "./src/models/**/*.core.ts"]
            : ["./dist/models/**/*.type.js", "./dist/models/**/*.core.js"],
        type: "sqlite",
        dbName: "./volumes/db/db.sqlite",
        subscribers: Subscribers,
        pool: {
            max: 2,
            maxWaitingClients: 4
        },
        debug: false, // Boolean(process.env.NODE_ENV === "development")
        resultCache: {
            adapter: RedisCacheAdapter,
            expiration: 500,
            options: {}
        }
    });
    console.log("Found Models: ", Object.entries(orm.getMetadata().getAll()).map(([name, meta]) => {
        return `${name} | ${meta.tableName}`;
    }).join("\n\t"));
    return orm;
}