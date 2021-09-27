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
exports.ReplayFileService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
let ReplayFileService = class ReplayFileService {
    async uploadReplayFile(fileUrl, directory, filename, filesize) {
        const fileStream = await this.fileStorageService.downloadFile(fileUrl);
        const buffer = await this.streamService.readableStreamToBuffer(fileStream);
        const datas = await Promise.all([
            this.fileStorageService.uploadFile(buffer, `${directory}/${filename}`, filesize),
            this.ballchasingService.uploadReplay(buffer)
        ]);
        return {
            ballchasing: datas[1],
            cdn: datas[0]
        };
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.FileStorageService),
    __metadata("design:type", Object)
], ReplayFileService.prototype, "fileStorageService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BallchasingService),
    __metadata("design:type", Object)
], ReplayFileService.prototype, "ballchasingService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.StreamService),
    __metadata("design:type", Object)
], ReplayFileService.prototype, "streamService", void 0);
ReplayFileService = __decorate([
    (0, inversify_1.injectable)()
], ReplayFileService);
exports.ReplayFileService = ReplayFileService;
