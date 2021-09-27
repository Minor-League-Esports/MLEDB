"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const apollo_server_express_1 = require("apollo-server-express");
const type_graphql_1 = require("type-graphql");
const inversify_config_1 = require("./services/inversify.config");
const core_1 = require("@mikro-orm/core");
const types_1 = require("./services/types");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const express_jwt_1 = __importDefault(require("express-jwt"));
const CustomAuthChecker_1 = require("./models/internal/Authentication/CustomAuthChecker");
const Authentication_resolver_1 = require("./models/db/Authentication/Authentication.resolver");
const graphql_1 = require("graphql");
const RequestContextGQLMiddleware = (x) => async (data, next) => {
    return await new Promise(resolve => {
        const wrappedFunction = async () => {
            const _output = await next();
            resolve(_output);
        };
        core_1.RequestContext.create(x.em, wrappedFunction);
    });
};
const GraphQLExceptionMiddleware = async (data, next) => {
    try {
        await next();
    }
    catch (e) {
        console.warn(e);
        if (e instanceof graphql_1.GraphQLError) {
            return e;
        }
        else {
            return new Error("Internal Server Error.");
        }
    }
};
class MLEGQLServer {
    async start() {
        // const schemaGenerator = this.orm.getSchemaGenerator();
        // await this.ls.log({updateSchema: await schemaGenerator.getUpdateSchemaSQL(true, true)}, "Update Script", undefined, true);
        const resolvers = process.env.NODE_ENV === "development" ? (await Promise.resolve().then(() => __importStar(require("./models/Resolvers")))).Resolvers : [Authentication_resolver_1.AuthenticationResolver];
        const gqlSchema = await (0, type_graphql_1.buildSchema)({
            authChecker: CustomAuthChecker_1.CustomAuthChecker,
            authMode: "null",
            resolvers,
            dateScalarMode: "isoDate",
            validate: false,
            globalMiddlewares: [
                RequestContextGQLMiddleware(this.orm),
                GraphQLExceptionMiddleware
            ]
        });
        const expressServer = (0, express_1.default)();
        const path = "/";
        expressServer.use((0, cors_1.default)());
        const apolloServer = new apollo_server_express_1.ApolloServer({
            schema: gqlSchema,
            context: ({ req }) => {
                const context = {
                    req,
                    // req.user comes from jwt
                    user: req.user
                };
                return context;
            }
        });
        expressServer.use(path, (0, express_jwt_1.default)({
            secret: "teehee",
            credentialsRequired: false,
            algorithms: ["HS256"]
        }));
        apolloServer.applyMiddleware({ app: expressServer, path });
        await expressServer.listen({ port: 4000 });
        this.ls.log("� Server ready");
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], MLEGQLServer.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], MLEGQLServer.prototype, "ls", void 0);
(0, inversify_config_1.initInversify)(true).then(() => {
    const MLEServer = new MLEGQLServer();
    MLEServer.start();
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
