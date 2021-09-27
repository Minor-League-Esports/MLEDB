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
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getORM = void 0;
const core_1 = require("@mikro-orm/core");
let orm;
async function getORM() {
    if (orm)
        return orm;
    orm = await core_1.MikroORM.init({
        entities: process.env.NODE_ENV === "development"
            ? ["./src/models/**/*.type.ts", "./src/models/**/*.core.ts"]
            : ["./dist/models/**/*.type.js", "./dist/models/**/*.core.js"],
        type: "postgresql",
        clientUrl: process.env["connstring"],
        subscribers: (await Promise.resolve().then(() => __importStar(require("../models/db/EventSubscribers")))).Subscribers,
        debug: true,
        resultCache: {
            expiration: 100,
            options: {}
        },
        pool: {
            min: 2,
            max: 10,
            idleTimeoutMillis: 500,
            reapIntervalMillis: 1000
        }
    });
    // Try to connect to the database once every minute
    // This should prevent cold start errors
    setInterval(async () => {
        if (!await orm.isConnected()) {
            await orm.close();
            await orm.connect();
        }
    }, 60000);
    return orm;
}
exports.getORM = getORM;
