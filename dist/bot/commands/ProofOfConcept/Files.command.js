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
exports.FilesCommand = void 0;
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../../services/types");
const CollectorHelpers_1 = require("../../helpers/CollectorHelpers");
const MLECommand_1 = require("../../helpers/MLECommand");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const inversify_config_1 = require("../../../services/inversify.config");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const CollectorHelpers_2 = require("../../helpers/CollectorHelpers");
class FilesCommand {
    async bucketDebug(command) {
        const reply = await this.fileStorageService.listAllFiles();
        await command.reply(`\n\`${reply.split(/<(?=[^/])/).join("\n<")}\``);
    }
    async uploadReplay(command) {
        await command.reply("Please upload your files now... you have 5 minutes. Type `continue` when done.");
        const collector = new CollectorHelpers_2.MultiMessageCollectorHelper(command);
        const messages = [];
        const uploadDataPromises = [];
        collector.add(async (message) => {
            var _a;
            if (message.content === "continue") {
                messages.forEach(m => m.delete());
                await message.reply("Please wait for uploads to finalize");
                const uploadDatas = await Promise.all(uploadDataPromises);
                for (const m of uploadDatas) {
                    await message.reply(`Replay URL: ${m.ballchasing.location}`);
                    await this.ballchasingService.getReplayStats(m.ballchasing.id);
                }
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS, "The next step in the process gets called here!"];
            }
            if (message.attachments.size) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const attachment of message.attachments.values()) {
                    const isReplay = (_a = attachment.name) === null || _a === void 0 ? void 0 : _a.endsWith(".replay");
                    if (!isReplay) {
                        return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT, "That does not appear to be a valid replay file."];
                    }
                    if (attachment && attachment.name) {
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
        collector.start();
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FileStorageService),
    __metadata("design:type", Object)
], FilesCommand.prototype, "fileStorageService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BallchasingService),
    __metadata("design:type", Object)
], FilesCommand.prototype, "ballchasingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.StreamService),
    __metadata("design:type", Object)
], FilesCommand.prototype, "streamService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReplayFileService),
    __metadata("design:type", Object)
], FilesCommand.prototype, "replayFileService", void 0);
__decorate([
    (0, discord_1.Command)("bucketDebug"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Lists all files in bucket"
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], FilesCommand.prototype, "bucketDebug", null);
__decorate([
    (0, discord_1.Command)("files"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Upload replay files to the bot",
        documentation: {
            verboseDescription: "Uploads replay files to the bot; does not save them to the database"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], FilesCommand.prototype, "uploadReplay", null);
exports.FilesCommand = FilesCommand;
