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
exports.SalaryCheckWorker = void 0;
const bullmq_1 = require("bullmq");
const IORedisFactory_1 = require("../../factories/IORedisFactory");
const types_1 = require("../../services/types");
const inversify_config_1 = require("../../services/inversify.config");
class SalaryCheck {
    constructor() {
        this.run = async () => {
            await this.ls.log("Running salaries...");
            this.salaryCheckService.pingAllValidPlatforms();
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SalaryCheckService),
    __metadata("design:type", Object)
], SalaryCheck.prototype, "salaryCheckService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], SalaryCheck.prototype, "ls", void 0);
// TODO: talk with Soviet about BaseWorker / Queue refactoring
async function run() {
    const s = new SalaryCheck();
    s.run();
}
exports.SalaryCheckWorker = new bullmq_1.Worker("salarycheck", run, { connection: (0, IORedisFactory_1.getRedis)() });
