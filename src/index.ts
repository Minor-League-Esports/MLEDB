import "reflect-metadata";
import {ApolloServer} from "apollo-server";
import {buildSchema} from "type-graphql";
import {MikroORM} from "@mikro-orm/core";
import {Resolvers} from "./models/Resolvers";

// This needs to be passed around to the resolvers
export let orm: MikroORM;


async function main() {
    orm = await MikroORM.init({
        entities: ["./src/models/**/*.type.ts"],
        type: "sqlite",
        dbName: "./db.sqlite"
    });
    if(process.env.DEV){
        console.log("Recreating schema...");
        const schemaGenerator = orm.getSchemaGenerator();
        // const deleteDump = await schemaGenerator.dropSchema();
        const updateDump = await schemaGenerator.updateSchema(true, false);
    }
    const schema = await buildSchema(
        {
            resolvers: Resolvers
        }
    );
    const server = new ApolloServer({schema, tracing:true});
    await server.listen({port: 4000, host:"0.0.0.0"});
    console.log("Server has started!");
}

main();

