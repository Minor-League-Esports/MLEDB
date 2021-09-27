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
exports.ProgressBarServiceService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
let ProgressBarServiceService = class ProgressBarServiceService {
    progressBar(i, length, barLength, startTime) {
        try {
            const fullRatio = length === 0
                ? 1
                : (i + 1) / length;
            const numFull = Math.floor(fullRatio * barLength);
            const numEmpty = barLength - numFull;
            const secondsElapsed = Math.floor((Date.now() - startTime.getTime()) / 1000);
            const itemsPerSecond = (i + 1) / secondsElapsed;
            const estSecRemaining = length === 0
                ? 0
                : (length - (i + 1)) / itemsPerSecond;
            // Format various pieces
            const progress = length === 0 ? "0/0" : `${i + 1}/${length}`;
            const percent = `${(fullRatio * 100).toFixed(0)}%`;
            const progressBar = `[${"=".repeat(numFull)}${" ".repeat(numEmpty)}]`;
            const elapsed = this.secondsToHoursMinutesSeconds(secondsElapsed);
            const remaining = this.secondsToHoursMinutesSeconds(estSecRemaining);
            return `\`\`\`${progressBar} ${progress} ${percent}\nElapsed   : ${elapsed}\nRemaining : ${remaining}\`\`\``;
        }
        catch (e) {
            this.ls.error(e, `Couldn't display progress bar (${i}/${length}, ${barLength})`);
            return "";
        }
    }
    secondsToHoursMinutesSeconds(seconds) {
        const h = Math.floor(seconds / 3600);
        seconds %= 3600;
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        const hStr = h
            ? `${h.toFixed(0)}h `
            : "";
        const mStr = h || m
            ? `${m.toFixed(0)}m `
            : "";
        const sStr = `${s.toFixed(0)}s`;
        return hStr + mStr + sStr;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ProgressBarServiceService.prototype, "ls", void 0);
ProgressBarServiceService = __decorate([
    (0, inversify_1.injectable)()
], ProgressBarServiceService);
exports.ProgressBarServiceService = ProgressBarServiceService;
