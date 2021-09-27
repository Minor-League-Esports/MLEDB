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
exports.ReplayUploadService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const CollectorHelpers_1 = require("../../bot/helpers/CollectorHelpers");
const Unicode_1 = require("../../models/db/Enums/Unicode");
let ReplayUploadService = class ReplayUploadService {
    upload(command, isLeagueMatch = false) {
        return new Promise(async (resolve, reject) => {
            const botEmbed = await this.des.getGenericEmbed("Please upload your files now... you have 5 minutes. Type `continue` when done **and** the bot has reacted to all your messages.");
            const botMessage = await command.reply(botEmbed);
            const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(command);
            const messages = [];
            const uploadDataPromises = [];
            let seriesReplays = [];
            let stopCollectingMessages = false;
            let stopSubmittingReplays = false;
            let reasonIsPNF = false;
            collector.add(async (message) => {
                var _a;
                if (stopCollectingMessages) {
                    return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
                }
                if (message.content === "continue") {
                    stopCollectingMessages = true;
                    if (message.deletable) {
                        await message.delete();
                    }
                    messages.forEach(m => m.delete());
                    await botMessage.edit(await this.des.getGenericEmbed("Finalizing Replays."));
                    const uploadDatas = await Promise.all(uploadDataPromises);
                    const replayPromises = [];
                    if (isLeagueMatch && uploadDatas.length != 5) {
                        await this.dhs.getQuickConfirmation(command.author, {
                            init: {
                                message: await this.des.getGenericEmbed("I have not collected 5 Replays yet. Is this intentional?", `${Unicode_1.Unicode.CHECKMARK_GREEN} if this was intentional, ${Unicode_1.Unicode.REJECT} to cancel the submission process.`)
                            },
                            onConfirm: { message: "Continuing with replay submission." },
                            onCancel: {
                                message: "Cancelling the replay submission. Please try again in the correct channel.",
                                callback: async () => {
                                    stopSubmittingReplays = true;
                                }
                            },
                            onTimeOut: {
                                message: await this.des.getGenericEmbed("Confirmation timed out. Please retry submission in the scheduling channel."),
                                callback: async () => {
                                    stopSubmittingReplays = true;
                                }
                            },
                            timeout: 1000 * 60 * 5
                        });
                    }
                    if (stopSubmittingReplays) {
                        return [CollectorHelpers_1.CollectorHelperExitStatus.DIE, "Replay Submission Cancelled"];
                    }
                    try {
                        for (const m of uploadDatas) {
                            const rawStats = await this.ballchasingService.getReplayStats(m.ballchasing.id);
                            replayPromises.push(await this.ballchasingService.mapReplayStats(rawStats, isLeagueMatch));
                        }
                        seriesReplays = seriesReplays.concat(replayPromises);
                        return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
                    }
                    catch (e) {
                        reject(e);
                        reasonIsPNF = true;
                        return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                    }
                }
                if (message.attachments.size) {
                    const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                    for (const attachment of message.attachments.values()) {
                        const isReplay = (_a = attachment.name) === null || _a === void 0 ? void 0 : _a.endsWith(".replay");
                        if (!isReplay) {
                            await botMessage.edit(await this.des.getGenericEmbed("This does not appear to be a valid replay file"));
                            return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
                        }
                        if (attachment && attachment.name) { //uploading here.
                            uploadDataPromises.push(this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size));
                            await message.react("✅");
                            messages.push(message);
                        }
                    }
                    return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
                }
                else {
                    return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL, "Please attach a file, or say `continue` to move on"];
                }
            });
            collector.onFail(async () => {
                if (isLeagueMatch && !reasonIsPNF) {
                    reject("The replay submission has been cancelled");
                }
            });
            collector.finally(async () => {
                resolve(seriesReplays);
            });
            await collector.start();
        });
    }
    getKey(seriesId) {
        return `seriesReplayUpload${seriesId}`;
    }
    async setIsUploading(seriesId) {
        return Boolean(await this.redis.set(this.getKey(seriesId), "true"));
    }
    async deleteKey(seriesId) {
        return Boolean(await this.redis.del(this.getKey(seriesId)));
    }
    async isUploading(seriesId) {
        return Boolean(await this.redis.get(this.getKey(seriesId)));
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ReplayFileService),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "replayFileService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.FileStorageService),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "fileStorageService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BallchasingService),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "ballchasingService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.StreamService),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "streamService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "fixtureService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "des", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "redis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], ReplayUploadService.prototype, "dhs", void 0);
ReplayUploadService = __decorate([
    (0, inversify_1.injectable)()
], ReplayUploadService);
exports.ReplayUploadService = ReplayUploadService;
