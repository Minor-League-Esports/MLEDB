"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModeService = void 0;
const Mode_1 = require("../../models/db/Enums/Mode");
const inversify_1 = require("inversify");
let ModeService = class ModeService {
    resolveMode(modeName) {
        switch (modeName.toUpperCase()) {
            case "1":
            case "ONE":
            case "1S":
            case "SOLO":
            case "SOLOS":
            case "1v1":
            case "1vs1":
                return Mode_1.Mode.SOLO;
            case "2":
            case "TWO":
            case "2S":
            case "TWOS":
            case "DOUBLE":
            case "DOUBLES":
            case "2v2":
            case "2vs2":
                return Mode_1.Mode.DOUBLES;
            case "3":
            case "THREE":
            case "3S":
            case "THREES":
            case "STANDARD":
            case "3v3":
            case "3vs3":
                return Mode_1.Mode.STANDARD;
            default:
                throw new Error(`Could not parse ${modeName} into a Mode`);
        }
    }
};
ModeService = __decorate([
    (0, inversify_1.injectable)()
], ModeService);
exports.ModeService = ModeService;
