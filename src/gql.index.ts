import "reflect-metadata";
import {ApolloServer} from "apollo-server-express";
import {buildSchema, MiddlewareFn} from "type-graphql";
import {initInversify, lazyInject} from "./services/inversify.config";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {TYPES} from "./services/types";
import express from "express";
import cors from "cors";
import jwt from "express-jwt";
import {CustomAuthChecker} from "./models/internal/Authentication/CustomAuthChecker";
import {AuthenticationResolver} from "./models/db/Authentication/Authentication.resolver";
import {GraphQLError} from "graphql";

const RequestContextGQLMiddleware: (x: MikroORM) => MiddlewareFn = (x: MikroORM) => async (data, next) => {
    return await new Promise<MiddlewareFn>(resolve => {
        const wrappedFunction = async () => {
            const _output = await next();
            resolve(_output);
        };
        RequestContext.create(x.em, wrappedFunction);
    });
};

const GraphQLExceptionMiddleware: MiddlewareFn = async (data, next) => {
    try {
        await next();
    } catch (_e) {
        const e: Error = _e;
        if(e instanceof GraphQLError) {
            return e;
        } else {
            return new Error("Internal Server Error.");
        }
    }
};

class MLEGQLServer {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    async start() {
        const schemaGenerator = this.orm.getSchemaGenerator();
        if (process.env.NODE_ENV === "development") {
            console.log("Development mode detected...");
            console.log("Attempting to update dev database schema to match local definition");
            // await schemaGenerator.updateSchema(false, true);
//             console.log(`
// ============================================================================
// ============================================================================
// ============================================================================
// ${await schemaGenerator.getUpdateSchemaSQL(false, true)} 
// ============================================================================
// ============================================================================
// ============================================================================
//             `);
        } else {
            console.log("Production mode...");
            console.log("SQL Update Script:");
            console.log(`
============================================================================
============================================================================
============================================================================
${await schemaGenerator.getUpdateSchemaSQL(false, true)} 
============================================================================
============================================================================
============================================================================
            `);
        }
        const resolvers: [any, ...any[]] = process.env.NODE_ENV === "development" ? (await import("./models/Resolvers")).Resolvers : [AuthenticationResolver];
        const gqlSchema = await buildSchema(
            {
                authChecker: CustomAuthChecker,
                authMode: "null",
                resolvers,
                dateScalarMode: "isoDate",
                validate: false,
                globalMiddlewares: [
                    RequestContextGQLMiddleware(this.orm),
                    GraphQLExceptionMiddleware
                ]
            }
        );
        const expressServer = express();
        const path = "/";

        expressServer.use(cors());

        const apolloServer = new ApolloServer({
            schema: gqlSchema,
            context: ({req}) => {
                const context = {
                    req,
                    // req.user comes from jwt
                    user: (<any>req).user
                };
                return context;
            }
        });

        expressServer.use(
            path,
            jwt({
                secret: "teehee",
                credentialsRequired: false,
                algorithms: ["HS256"]
            })
        );

        apolloServer.applyMiddleware({app: expressServer, path});

        await expressServer.listen({port: 4000});
        console.log("� Server ready");
    }
}

initInversify(true).then(() => {
    const MLEServer = new MLEGQLServer();
    MLEServer.start().then(() => {
        console.log("Goodbye!");
    });
});


// async function main() {
//     await initInversify(true);
//     const orm = await getORM();
//     const schemaGenerator = orm.getSchemaGenerator();
//     if (process.env.NODE_ENV === "development") {
//         // const deleteDump = await schemaGenerator.dropSchema();
//         console.log("Attempting to update schema to match");
//         await schemaGenerator.updateSchema(false);
//     } else {
//         console.log("SQL To update schema to expectations:");
//         console.log(await schemaGenerator.getUpdateSchemaSQL(false));
//     }
//
//     const schema = await buildSchema(
//         {
//             resolvers: (await import("./models/Resolvers")).Resolvers,
//             dateScalarMode: "isoDate",
//             validate: false,
//             globalMiddlewares: [
//                 RequestContextGQLMiddleware(orm)
//             ]
//         }
//     );
//     const server = new ApolloServer({schema, tracing: true});
//     await server.listen({port: 4000, host: "0.0.0.0"});
//     console.log("Server has started!");
// }

// // noinspection JSIgnoredPromiseFromCall
// main();

