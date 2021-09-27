"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimit = void 0;
let currentWait = Promise.resolve();
function RateLimit(rate) {
    return function (target, propertyKey, descriptor) {
        const method = descriptor.value;
        descriptor.value = async function (...args) {
            await currentWait;
            currentWait = currentWait.then(() => new Promise(resolve => setTimeout(resolve, rate)));
            const result = await method.apply(this, args);
            return result;
        };
        return descriptor;
    };
}
exports.RateLimit = RateLimit;
