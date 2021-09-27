"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContextService = void 0;
const inversify_1 = require("inversify");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const createNamespace = require("cls-hooked").createNamespace;
const namespace = createNamespace("MLEDB");
let ContextService = class ContextService {
    async runInContext(func) {
        return new Promise((resolve, reject) => {
            const wrappedFunction = async () => {
                try {
                    const output = await func();
                    resolve(output);
                }
                catch (e) {
                    reject(e);
                }
            };
            namespace.runPromise(wrappedFunction);
        });
    }
    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    async set(name, value) {
        await namespace.set(name, value);
    }
    async get(name) {
        try {
            return await namespace.get(name);
        }
        catch (e) {
            return undefined;
        }
    }
};
ContextService = __decorate([
    (0, inversify_1.injectable)()
], ContextService);
exports.ContextService = ContextService;
