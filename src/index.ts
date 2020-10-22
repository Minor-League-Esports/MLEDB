import "reflect-metadata";
import {ApolloServer} from "apollo-server";
import {buildSchema} from "type-graphql";
import {MikroORM} from "@mikro-orm/core";
import {Resolvers} from "./models/Resolvers";
import {Subscribers} from "./models/EventSubscribers";

// This needs to be passed around to the resolvers
export let orm: MikroORM;


async function main() {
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
    if(process.env.DEV){
        console.log("Recreating schema...");
        const schemaGenerator = orm.getSchemaGenerator();
        // const deleteDump = await schemaGenerator.dropSchema();
        const updateDump = await schemaGenerator.updateSchema(true, false);
    }
    const schema = await buildSchema(
        {
            resolvers: Resolvers,
            dateScalarMode: "isoDate"
        }
    );
    const server = new ApolloServer({schema, tracing:true});
    await server.listen({port: 4000, host:"0.0.0.0"});
    console.log("Server has started!");
}

main();

