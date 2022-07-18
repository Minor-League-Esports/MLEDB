import {MikroORM} from "@mikro-orm/core";
import {readFileSync} from "fs";

let orm: MikroORM;

export async function getORM(): Promise<MikroORM> {
    if (orm) return orm;
    const ca = readFileSync("ca-certificate.crt").toString();

    orm = await MikroORM.init({
        entities: process.env.NODE_ENV === "development"
            ? ["./src/models/**/*.type.ts", "./src/models/**/*.core.ts"]
            : ["./dist/models/**/*.type.js", "./dist/models/**/*.core.js"],
        type: "postgresql",
        driverOptions: {
            connection: Boolean(process.env.SPROCKET) ? {} : {
                ssl: {
                    rejectUnauthorized: false,
                    ca: ca,
                }
            }
        },
        clientUrl: process.env["connstring"],
        subscribers: (await import("../models/db/EventSubscribers")).Subscribers,
        debug: Boolean(process.env?.NODE_ENV !== "production" || process.env.SPROCKET),
        resultCache: {
            expiration: 100,
            options: {}
        },
    });

    // Try to connect to the database once every minute
    // This should prevent cold start errors
    setInterval(async () => {
        if (!await orm.isConnected()){
            await orm.close();
            await orm.connect();
        }
    }, 60000);
    return orm;
}
