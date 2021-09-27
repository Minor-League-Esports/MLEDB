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
exports.getChrono = void 0;
const chrono = __importStar(require("chrono-node"));
// Customize Chrono to assume Eastern Time
const chronoEastern = chrono.casual.clone();
async function getChrono() {
    // Get our timezone offset by checking if we are in Daylight Savings Time or not
    // Daylight Savings Time is the most nonsensical thing ever created
    // https://www.change.org/search?q=daylight%20savings
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    // DST Start
    const firstOfMarch = new Date(currentYear, 2, 1);
    const daysUntilFirstSundayInMarch = (7 - firstOfMarch.getDay()) % 7;
    const secondSundayInMarch = firstOfMarch.getDate() + daysUntilFirstSundayInMarch + 7;
    // In UTC, DST in America begins on the second Sunday in March at 07:00am
    const dstStartDate = new Date(currentYear, 2, secondSundayInMarch, 7);
    // DST End
    const firstOfNovember = new Date(currentYear, 10, 1);
    const daysUntilFirstSundayInNov = (7 - firstOfNovember.getDay()) % 7;
    const firstSundayInNovember = firstOfNovember.getDate() + daysUntilFirstSundayInNov;
    // In UTC, DST in America ends on the first Sunday in November at 06:00am
    const dstEndDate = new Date(currentYear, 10, firstSundayInNovember, 6);
    const currentTimezoneOffset = currentDate > dstStartDate && currentDate < dstEndDate ? -240 : -300;
    chronoEastern.refiners.push({
        refine: (context, results) => {
            results.forEach(r => {
                r.start.assign("timezoneOffset", currentTimezoneOffset);
                r.end && r.end.assign("timezoneOffset", currentTimezoneOffset);
            });
            return results;
        }
    });
    return chronoEastern;
}
exports.getChrono = getChrono;
