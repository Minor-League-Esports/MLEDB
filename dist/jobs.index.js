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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const inversify_config_1 = require("./services/inversify.config");
const cluster_1 = __importDefault(require("cluster"));
const types_1 = require("./services/types");
async function start() {
    if (cluster_1.default.isMaster) {
        cluster_1.default.fork();
        return;
    }
    else {
        const container = await (0, inversify_config_1.initInversify)(true);
        const logService = container.get(types_1.TYPES.LogService);
        const workers = await Promise.resolve().then(() => __importStar(require("./jobs/Workers")));
        await logService.log(JSON.stringify({ available_workers: Object.keys(workers) }) + "\n ~Listening for jobs~");
    }
}
start();
