import {MikroORM} from "@mikro-orm/core";

let orm: MikroORM;

export async function getORM(): Promise<MikroORM> {
    if (orm) return orm;
    orm = await MikroORM.init({
        entities: process.env.NODE_ENV === "development"
            ? ["./src/models/**/*.type.ts", "./src/models/**/*.core.ts"]
            : ["./dist/models/**/*.type.js", "./dist/models/**/*.core.js"],
        type: "postgresql",
        clientUrl: process.env["connstring"],
        subscribers: (await import("../models/db/EventSubscribers")).Subscribers,
        debug: true, // Boolean(process.env.NODE_ENV === "development")
        resultCache: {
            expiration: 100,
            options: {}
        },
        pool: {
            min: 0,
            max: 2,
            softIdleTimeoutMillis: 500,
            refreshIdle: true,
            afterCreate: () => console.log("Established new connection in pool.")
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