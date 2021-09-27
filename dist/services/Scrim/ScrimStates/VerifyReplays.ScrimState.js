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
exports.verifyReplays = void 0;
const inversify_config_1 = require("../../inversify.config");
const types_1 = require("../../types");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const core_1 = require("@mikro-orm/core");
const SeriesReplay_type_1 = require("../../../models/db/SeriesReplay/SeriesReplay.type");
class VerifyReplaysScrimState {
    constructor() {
        this.verifyReplays = async (scrim) => {
            // These functions return a string if they error out,
            // and we end up sending those strings to the player
            const checks = await Promise.all([
                this.generateConfirmationEmbed(scrim),
                this.checkTeams(scrim),
                this.checkDates(scrim),
                this.checkReplayIds(scrim)
            ]);
            const errors = checks.filter(e => e);
            if (errors.length) {
                await this.sis.setResetReplaysReason(scrim, errors.join("\n\n"));
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
            }
            else {
                await this.sis.setReplaysVerified(scrim);
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_REPLAYS);
            }
        };
        /**
         * Make sure we are capable of generating a confirmation message.
         */
        this.generateConfirmationEmbed = async (scrim) => {
            try {
                await this.ses.getOptsPendingReplayConfirm(scrim);
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                const msg = "Failed to generate confirmation message.";
                await this.ls.reportException(e, `${scrim.state} ${msg}`);
                return msg;
            }
        };
        /**
         * Check every replay's teams to see if we can match all of our expected teams to a replay.
         */
        this.checkTeams = async (scrim) => {
            try {
                const replayTeams = await this.sis.getReplayTeams(scrim);
                const expectedTeams = await this.sis.getExpectedReplayTeams(scrim);
                // Filter expectedTeams to find all expected teams that cannot be matched to a replayTeam.
                // For each expectedTeam, find a replayTeam where every player on BLUE 
                // can be matched to BLUE on the expectedTeam, and likewise with orange.
                // If BLUE to BLUE doesn't work, try BLUE to ORANGE as well.
                // Since we're only looking for replays that DON'T match, 
                // return the expectedTeam if we failed to find matches.
                const foundExpected = [];
                const foundReplay = [];
                const missingTeams = [];
                // Use every instead of forEach so we can break out with a falsy value
                expectedTeams.every((expectedTeamSet) => {
                    // Skip if we already found a team that we expected
                    if (foundExpected.includes(expectedTeamSet)) {
                        return true;
                    }
                    const expectedTeamHashes = [expectedTeamSet.blue.map(p => p.id).sort().join(""), expectedTeamSet.orange.map(p => p.id).sort().join("")];
                    replayTeams.every((replayTeamSet) => {
                        // Skip if we have already found a replay that matches
                        if (foundReplay.includes(replayTeamSet)) {
                            return true;
                        }
                        const blueReplayHash = replayTeamSet.blue.map(p => p.id).sort().join("");
                        const orangeReplayHash = replayTeamSet.orange.map(p => p.id).sort().join("");
                        if (expectedTeamHashes.includes(blueReplayHash) &&
                            expectedTeamHashes.includes(orangeReplayHash) &&
                            blueReplayHash !== orangeReplayHash) {
                            // We have found a good replay
                            foundExpected.push(expectedTeamSet);
                            foundReplay.push(replayTeamSet);
                            return false;
                        }
                        return true;
                    });
                    // Done checking replayTeams, we got a miss here
                    if (!foundExpected.includes(expectedTeamSet)) {
                        missingTeams.push(expectedTeamSet);
                    }
                    return true;
                });
                await this.ls.debug(JSON.stringify(replayTeams.map(r => `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange.map(p => p.name).join(", ")}\n`).join("\n"), null, 2), "replayTeams (players in this scrim who were found in the replay)");
                await this.ls.debug(JSON.stringify(expectedTeams.map(r => `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange.map(p => p.name).join(", ")}\n`).join("\n"), null, 2), "expectedTeams (the teams I am trying to find)");
                await this.ls.debug(JSON.stringify(missingTeams.map(r => `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange.map(p => p.name).join(", ")}\n`).join("\n"), null, 2), "missingTeams (the teams that are in expectedTeams, but not replayTeams)");
                if (missingTeams.length) {
                    return `Expected replays not found:
${missingTeams.map(r => `\`BLUE  :\` ${r.blue.map(p => p.name).join(", ")}\n\`ORANGE:\` ${r.orange.map(p => p.name).join(", ")}\n`).join("\n")}`;
                }
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                const msg = "Error attempting to verify teams in replays.";
                await this.ls.reportException(e, `${scrim.state} ${msg}`);
                return msg;
            }
        };
        /**
         * Ensure the replays are "fresh".
         * Replays don't have time zones, they're in local time of whatever machine saves the replay.
         * Due to this, we have to be really liberal with how stale a replay can be before we prevent it from working.
         * I chose 26 hours, because that's 3 hours longer than the oldest a valid replay could appear.
         * 26 hours -> a replay played 3 hours ago in a time zone 23 hours behind us.
         */
        this.checkDates = async (scrim) => {
            const currentDate = +new Date();
            for (const sr of scrim.seriesReplays) {
                const replayDate = +new Date(sr.played);
                if (currentDate - replayDate > 1000 * 60 * 60 * 26) {
                    return "Your replays appear too old to count for a current scrim.";
                }
            }
        };
        this.checkReplayIds = async (scrim) => {
            const replayGuids = scrim.seriesReplays.map(sr => sr.matchGuid);
            const em = this.orm.em;
            await this.ls.log(JSON.stringify(replayGuids));
            const result = await em.createQueryBuilder(SeriesReplay_type_1.SeriesReplay).select("matchGuid").where({
                matchGuid: {
                    $in: replayGuids
                }
            }).execute();
            if (result.length) {
                return "A replay you provided has already been submitted as part of another scrim or league series.";
            }
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], VerifyReplaysScrimState.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], VerifyReplaysScrimState.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], VerifyReplaysScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], VerifyReplaysScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], VerifyReplaysScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], VerifyReplaysScrimState.prototype, "orm", void 0);
const _scrimStateFunc = new VerifyReplaysScrimState();
exports.verifyReplays = _scrimStateFunc.verifyReplays.bind(_scrimStateFunc);
