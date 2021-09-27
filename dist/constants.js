"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileExtension = void 0;
exports.fileExtension = process.env["NODE_ENV"] === "development" ? ".ts" : ".js";
