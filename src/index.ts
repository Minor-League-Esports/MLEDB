import "reflect-metadata";
import {ApolloServer} from "apollo-server";
import {buildSchema} from "type-graphql";
import {Resolvers} from "./models/Resolvers";
import {getORM} from "./factories/ORMFactory";
import {initInversify} from "./services/inversify.config";

async function main() {
    await initInversify(true);
    const orm = await getORM();
    if (process.env.NODE_ENV === "development") {
        console.log("Recreating schema...");
        const schemaGenerator = orm.getSchemaGenerator();
        // const deleteDump = await schemaGenerator.dropSchema();
        const updateDump = await schemaGenerator.updateSchema(true, false);
        console.log(await schemaGenerator.getUpdateSchemaSQL(true, true));
    }
    const schema = await buildSchema(
        {
            resolvers: Resolvers,
            dateScalarMode: "isoDate",
            validate: false
        }
    );
    const server = new ApolloServer({schema, tracing: true});
    await server.listen({port: 4000, host: "0.0.0.0"});
    console.log("Server has started!");
}

main();

