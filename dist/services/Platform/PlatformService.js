"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlatformService = void 0;
const inversify_1 = require("inversify");
const Platform_1 = require("../../models/db/Enums/Platform");
let PlatformService = class PlatformService {
    resolvePlatform(name) {
        switch (name.toUpperCase()) {
            case "STEAM":
                return Platform_1.Platform.STEAM;
            case "EPIC":
                return Platform_1.Platform.EPIC;
            case "PSN":
            case "PS3":
            case "PS4":
            case "PS5":
                return Platform_1.Platform.PS4;
            case "XBOX":
            case "MSN":
                return Platform_1.Platform.XBOX;
            default:
                return Platform_1.Platform.UNKNOWN;
        }
    }
    platformToRtn(platform) {
        switch (platform) {
            case Platform_1.Platform.EPIC:
                return "epic";
            case Platform_1.Platform.PS4:
                return "psn";
            case Platform_1.Platform.STEAM:
                return "steam";
            case Platform_1.Platform.XBOX:
                return "xbl";
            case Platform_1.Platform.UNKNOWN:
                throw new Error("Unable to identify rtn version of Unknown Platform!");
        }
    }
};
PlatformService = __decorate([
    (0, inversify_1.injectable)()
], PlatformService);
exports.PlatformService = PlatformService;
