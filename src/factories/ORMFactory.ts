import {MikroORM} from "@mikro-orm/core";
import {Subscribers} from "../models/db/EventSubscribers";

let orm: MikroORM;

export async function getORM(): Promise<MikroORM> {
    if (orm) return orm;
    orm = await MikroORM.init({
        entities: process.env.NODE_ENV === "development"
            ? ["./src/models/**/*.type.ts", "./src/models/**/*.core.ts"]
            : ["./dist/models/**/*.type.js", "./dist/models/**/*.core.js"],
        type: "postgresql",
        clientUrl: process.env["connstring"],
        subscribers: Subscribers,
        debug: true, // Boolean(process.env.NODE_ENV === "development")
        resultCache: {
            expiration: 100,
            options: {}
        }
    });
    console.log("Found Models: ", Object.entries(orm.getMetadata().getAll()).map(([name, meta]) => {
        return `${name} | ${meta.tableName}`;
    }).join("\n\t"));
    // Try to connect to the database once every minute
    // This should prevent cold start errors
    setInterval(async () => {
        if (!await orm.isConnected()){
            await orm.connect();
        }
    }, 60000);
    return orm;
}