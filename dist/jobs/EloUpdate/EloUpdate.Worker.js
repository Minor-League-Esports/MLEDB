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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EloUpdateWorker = void 0;
const helpers_1 = require("../helpers");
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const core_1 = require("@mikro-orm/core");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const addDays_1 = __importDefault(require("date-fns/addDays"));
class EloUpdateWorker extends helpers_1.BaseWorker {
    constructor() {
        super(...arguments);
        this.handler = async (job) => {
            var _a;
            const rankdowns = (_a = job.data.rankdowns) !== null && _a !== void 0 ? _a : true;
            const since = (0, addDays_1.default)(new Date(), -30);
            const effectiveEloTuples = await this.eloDbService.getEffectiveEloAndPlayerIdForPlayersWithEloInPeriod(since);
            let rankoutPlayerIds = [];
            // Process rankouts
            if (rankdowns && !(await this.rosterLockService.isRosterLocked())) {
                await this.ls.log(Unicode_1.Unicode.HANDS_MUSCLE, "Running Rankouts");
                if (effectiveEloTuples.length) {
                    rankoutPlayerIds = await this.ews.processAllRankouts(effectiveEloTuples);
                }
            }
            else {
                await this.ls.warn(Unicode_1.Unicode.WARNING, "Skipping Rankouts!");
            }
            const salaryUpdateTuples = effectiveEloTuples.filter(([playerId]) => !rankoutPlayerIds.some((_playerId) => _playerId === playerId));
            await this.ls.log(Unicode_1.Unicode.HANDS_MUSCLE, "Updating Salaries");
            await this.ls.log(JSON.stringify(salaryUpdateTuples), "Players getting updated salaries");
            const updatedPlayers = await this.ews.processSalaryUpdates(salaryUpdateTuples);
            const now = new Date();
            const upcommingSeason = await this.seasonService.getUpcomingSeason();
            if (upcommingSeason) {
                //subtract the unix time of current time from season start data then convert difference to days and check if season starts in less than 7 days
                if (now.getTime() <= upcommingSeason.startDate.getTime() && ((upcommingSeason.startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24) <= 7)) {
                    //getting all the players currently on a team
                    const playersOnTeams = await this.playerService.getPlayers({ team: { division: { name: { $ne: "Meta" } } } });
                    //checking if each player within this subset is eligible, if they aren't then increase their salary by 1
                    for (let index = 0; index < playersOnTeams.length; index++) {
                        const player = playersOnTeams[index];
                        const isEligible = await this.eligibilityService.isEligible(player);
                        if (!isEligible) {
                            //if the player is already included in updatedPlayers then modify the object that's already inside the array...
                            //otherwise modify this object and append it to updatedPlayers
                            const indexOfPlayer = updatedPlayers.findIndex(uP => uP.id === player.id);
                            if (indexOfPlayer >= 0) {
                                const updatedPlayer = updatedPlayers[indexOfPlayer];
                                await this.ls.log(`${updatedPlayer.name} is not eligible and will receive a penalty\nold salary: ${updatedPlayer.salary}\nnew salary: ${updatedPlayer.salary + 1}`);
                                updatedPlayer.salary += 1;
                                updatedPlayers[indexOfPlayer] = updatedPlayer;
                            }
                            else {
                                await this.ls.log(`${player.name} is not eligible and will receive a penalty\nold salary: ${player.salary}\nnew salary: ${player.salary + 1}`);
                                player.salary += 1;
                                updatedPlayers.push(player);
                            }
                        }
                    }
                }
            }
            if (updatedPlayers.length) {
                await this.orm.em.persistAndFlush(updatedPlayers);
            }
        };
    }
    jobType() {
        return helpers_1.Jobs.ELO_UPDATE;
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloDbService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "eloDbService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "eloService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloWorkerService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "ews", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EloUpdateWorker.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "seasonService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "eligibilityService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.RosterLockService),
    __metadata("design:type", Object)
], EloUpdateWorker.prototype, "rosterLockService", void 0);
const _EloUpdateWorker = new EloUpdateWorker();
exports.EloUpdateWorker = _EloUpdateWorker;
