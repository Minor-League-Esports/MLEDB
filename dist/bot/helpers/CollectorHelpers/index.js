"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollectorHelperExitStatus = exports.defaultOptions = exports.CollectorType = void 0;
__exportStar(require("./MultiMessageCollectorHelper"), exports);
__exportStar(require("./ReactionCollectorHelpers"), exports);
__exportStar(require("./SingleMessageCollectorHelper"), exports);
var CollectorType;
(function (CollectorType) {
    CollectorType[CollectorType["MESSAGE"] = 0] = "MESSAGE";
    CollectorType[CollectorType["REACTION"] = 1] = "REACTION";
})(CollectorType = exports.CollectorType || (exports.CollectorType = {}));
exports.defaultOptions = {
    resetTimerOnFail: true,
    resetTimerOnWait: false
};
var CollectorHelperExitStatus;
(function (CollectorHelperExitStatus) {
    CollectorHelperExitStatus["SUCCESS"] = "SUCCESS";
    CollectorHelperExitStatus["WAIT"] = "WAIT";
    CollectorHelperExitStatus["FAIL"] = "FAIL";
    /**
     * Immediately exit the collector, do not call the .finally function
     */
    CollectorHelperExitStatus["DIE"] = "DIE";
})(CollectorHelperExitStatus = exports.CollectorHelperExitStatus || (exports.CollectorHelperExitStatus = {}));
