"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestContextGuard = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
class RequestContextGuardWrapper {
    constructor() {
        this.Guard = async (a, b, next) => {
            return new Promise(resolve => {
                const wrappedFunction = async () => {
                    const _output = await next();
                    resolve(_output);
                };
                const namespaceFunction = async () => await this.cs.runInContext(wrappedFunction);
                core_1.RequestContext.create(this.orm.em, namespaceFunction);
            });
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], RequestContextGuardWrapper.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], RequestContextGuardWrapper.prototype, "cs", void 0);
const x = new RequestContextGuardWrapper();
exports.RequestContextGuard = x.Guard.bind(x);
