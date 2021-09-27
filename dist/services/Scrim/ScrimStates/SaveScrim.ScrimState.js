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
exports.saveScrim = void 0;
const inversify_config_1 = require("../../inversify.config");
const types_1 = require("../../types");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const Queues_1 = require("../../../jobs/Queues");
const core_1 = require("@mikro-orm/core");
class SaveScrimScrimState {
    constructor() {
        this.saveScrim = async (scrim) => {
            var _a;
            let dbScrimId;
            const stupidReplays = JSON.parse(JSON.stringify(scrim.seriesReplays));
            await this.cs.set("scrim-state", scrim.state);
            // Get a fresh identity map
            try {
                await this.ls.log(1);
                const series = await this.sms.saveScrimToDatabase(scrim);
                await this.ls.debug("Saving elo for replays...\n" + JSON.stringify(series.replays.getItems().map(r => r.id)), "Saving ELO!");
                await this.ls.log(2);
                const _series = await this.seriesService.getSeriesById(series.id, false);
                try {
                    await this.ls.log(3);
                    for (const replay of _series.replays.getItems()) {
                        await this.ls.log("elo");
                        const elos = await this.eloService.calculatePlayerElos(replay.id);
                        await this.eloDbService.saveEloData(elos);
                    }
                    await this.ls.log(4);
                    dbScrimId = (_a = series.scrim) === null || _a === void 0 ? void 0 : _a.id; // We just saved the series with a scrim so we know this is not undefined
                    scrim.seriesReplays = stupidReplays;
                    await Promise.all([
                        this.sss.queueJob(scrim, ScrimState_1.ScrimState.DONE),
                        Queues_1.ReportCardQueue.queue.add(series.id.toString(), { seriesId: series.id }),
                        Queues_1.EligibilityQueue.queue.add(dbScrimId.toString(), { dbScrimId })
                    ]);
                    await this.ls.log(5);
                    return;
                }
                catch (e) {
                    if (!(e instanceof Error))
                        throw e;
                    await this.ls.reportException(e, "Error Saving Scrim ELO!");
                    throw e;
                }
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Saving Scrim Error. This means there is now likely broken data!");
                await this.sis.setCancelReason(scrim, "There was a problem saving your scrim. Please try again.");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
            }
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "sms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "eloService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloDbService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "eloDbService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], SaveScrimScrimState.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "seriesService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], SaveScrimScrimState.prototype, "cs", void 0);
const _scrimStateFunc = new SaveScrimScrimState();
exports.saveScrim = _scrimStateFunc.saveScrim.bind(_scrimStateFunc);
