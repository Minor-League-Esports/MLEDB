"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArrayHelperService = void 0;
const inversify_1 = require("inversify");
let ArrayHelperService = class ArrayHelperService {
    /**
     * Split an array into smaller arrays up to num in length, and return a new array populated with them.
     */
    async splitArrayUpTo(array, num = 100) {
        const arr = [];
        while (array.length > 0) {
            arr.push(array.splice(0, num));
        }
        return arr;
    }
};
ArrayHelperService = __decorate([
    (0, inversify_1.injectable)()
], ArrayHelperService);
exports.ArrayHelperService = ArrayHelperService;
