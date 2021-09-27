"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ColorService = void 0;
const inversify_1 = require("inversify");
const Color_1 = require("../../models/db/Enums/Color");
let ColorService = class ColorService {
    /**
     * Get the opposite color of the input.
     * @param color The color to get the opposite color for
     * @returns Returns the opposite of the input color, Blue->Orange, Orange->Blue. Returns null if the input color is null.
     */
    getOtherColor(color) {
        switch (color) {
            case null:
                return null;
            case Color_1.Color.BLUE:
                return Color_1.Color.ORANGE;
            case Color_1.Color.ORANGE:
                return Color_1.Color.BLUE;
            default:
                throw new Error(`Could not getOtherColor for color=${color}`);
        }
    }
};
ColorService = __decorate([
    (0, inversify_1.injectable)()
], ColorService);
exports.ColorService = ColorService;
