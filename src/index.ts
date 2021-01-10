import "reflect-metadata";
import {ApolloServer} from "apollo-server";
import {buildSchema, MiddlewareFn} from "type-graphql";
import {Resolvers} from "./models/Resolvers";
import {getORM} from "./factories/ORMFactory";
import {initInversify} from "./services/inversify.config";
import {MikroORM, RequestContext} from "@mikro-orm/core";

const RequestContextGQLMiddleware: (x: MikroORM) => MiddlewareFn = (x: MikroORM) => async (data, next) => {
    const output = await new Promise<MiddlewareFn>(resolve => {
        const wrappedFunction = async () => {
            const _output = await next();
            resolve(_output);
        }
        RequestContext.create(x.em, wrappedFunction);
    })
    return output;
}

async function main() {
    await initInversify(true);
    const orm = await getORM();
    const schemaGenerator = orm.getSchemaGenerator();
    if (process.env.NODE_ENV === "development") {
        // const deleteDump = await schemaGenerator.dropSchema();
        console.log("Attempting to update schema to match")
        const updateDump = await schemaGenerator.updateSchema(false);
    } else {
        console.log("SQL To update schema to expectations:")
        console.log(await schemaGenerator.getUpdateSchemaSQL(false));
    }

    const schema = await buildSchema(
        {
            resolvers: Resolvers,
            dateScalarMode: "isoDate",
            validate: false,
            globalMiddlewares: [
                RequestContextGQLMiddleware(orm)
            ]
        }
    );
    const server = new ApolloServer({schema, tracing: true});
    await server.listen({port: 4000, host: "0.0.0.0"});
    console.log("Server has started!");
}

main();

