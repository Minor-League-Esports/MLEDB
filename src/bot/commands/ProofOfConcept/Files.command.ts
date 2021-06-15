import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { IBallchasingService } from "../../../services/Ballchasing/BallchasingService";
import { IFileStorageService } from "../../../services/FileStorage/FileStorageService";
import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { TYPES } from "../../../services/types";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput } from "../../helpers/CollectorHelpers";
import { MLECommand } from "../../helpers/MLECommand";
import { IReplayFileService, ReplayFileUploadDatas } from "../../../services/ReplayFile/ReplayFileService";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { IStreamService } from "../../../services/Stream/StreamService";
import { lazyInject } from "../../../services/inversify.config";
import { Message } from "discord.js";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";

export abstract class FilesCommand {
    @lazyInject(TYPES.FileStorageService)
    fileStorageService: IFileStorageService;
    @lazyInject(TYPES.BallchasingService)
    ballchasingService: IBallchasingService;
    @lazyInject(TYPES.StreamService) streamService: IStreamService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;

    @Command("bucketDebug")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Lists all files in bucket",
    })
    @MLECommand()
    async bucketDebug(command: CommandMessage): Promise<void> {
        const reply: string = await this.fileStorageService.listAllFiles();
        await command.reply(`\n\`${reply.split(/<(?=[^/])/).join("\n<")}\``);
    }

    @Command("files")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Upload replay files to the bot",
        documentation: {
            verboseDescription: "Uploads replay files to the bot; does not save them to the database",
        },
    })
    @MLECommand()
    async uploadReplay(command: CommandMessage): Promise<void> {
        await command.reply("Please upload your files now... you have 5 minutes. Type `continue` when done.");

        const collector = new MultiMessageCollectorHelper(command);

        const messages: Message[] = [];
        const uploadDataPromises: Promise<ReplayFileUploadDatas>[] = [];
        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if (message.content === "continue") {
                messages.forEach(m => m.delete());
                await message.reply("Please wait for uploads to finalize");
                const uploadDatas = await Promise.all(uploadDataPromises);
                for (const m of uploadDatas) {
                    await message.reply(`Replay URL: ${m.ballchasing.location}`);
                    await this.ballchasingService.getReplayStats(m.ballchasing.id);
                }

                return [CollectorHelperExitStatus.SUCCESS, "The next step in the process gets called here!"];
            }

            if (message.attachments.size) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const attachment of message.attachments.values()) {
                    const isReplay = attachment.name?.endsWith(".replay");
                    if (!isReplay) {
                        return [CollectorHelperExitStatus.WAIT, "That does not appear to be a valid replay file."];
                    }
                    if (attachment && attachment.name) {
                        uploadDataPromises.push(
                            this.replayFileService.uploadReplayFile(
                                attachment.url,
                                directory,
                                attachment.name,
                                attachment.size
                            )
                        );
                        await message.react("✅");
                        messages.push(message);
                    }
                }
                return [CollectorHelperExitStatus.WAIT];
            } else {
                return [CollectorHelperExitStatus.FAIL, "Please attach a file, or say `continue` to move on"];
            }
        });

        collector.start();
    }
}
