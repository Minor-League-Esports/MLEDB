import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IFileStorageService} from "../../../services/FileStorage/FileStorageService";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper
} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";
import {BallchasingUploadResponse, IBallchasingService} from "../../../services/Ballchasing/BallchasingService";
import {IStreamService} from "../../../services/Stream/StreamService";


export abstract class FilesCommand {
    @lazyInject(TYPES.FileStorageService) fileStorageService: IFileStorageService;
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.StreamService) streamService: IStreamService;

    @Command("upload")
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Upload Files",
    })
    @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
    @MLECommand()
    async uploadFile(command: CommandMessage) {
        await command.reply("Please upload your files now... you have 5 minutes")

        const collector = new MultiMessageCollectorHelper(command);
        const messages: Message[] = [];
        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if (message.content === "continue") {
                messages.forEach(m => m.delete());
                return [CollectorHelperExitStatus.SUCCESS, "Processing Files, please be patient"];
            }

            if (message.attachments.size) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const [key, attachment] of message.attachments) {
                    if (attachment && attachment.name) {
                        const fileStream = await this.fileStorageService.downloadFile(attachment.url);
                        const buffer = await this.streamService.readableStreamToBuffer(fileStream);

                        await this.fileStorageService.uploadFile(buffer, `${directory}/${attachment.name}`, attachment.size);
                        await message.react("✅");
                        messages.push(message);
                    }
                }
                return [CollectorHelperExitStatus.WAIT];
            } else {
                return [CollectorHelperExitStatus.FAIL, "Please attach a file, or say `continue` to move on"]
            }
        })

        collector.start();

    }

    @Command("bucketDebug")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Lists all files in bucket",
    })
    @MLECommand()
    async bucketDebug(command: CommandMessage) {
        let reply: string;
        reply = await this.fileStorageService.listAllFiles();
        await command.reply(`\n\`${reply.split(/<(?=[^/])/).join("\n<")}\``)
    }

    @Command("uploadReplay")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Uploads a replay file, does not save it in the database"
    })
    @MLECommand()
    async uploadReplay(command: CommandMessage) {
        await command.reply("Please upload your files now... you have 5 minutes");

        const collector = new MultiMessageCollectorHelper(command);
        const messages: Message[] = [];
        const ballchasingUploadPromises: Promise<BallchasingUploadResponse>[] = [];
        const spacesUploadPromises: Promise<boolean>[] = [];
        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if (message.content === "continue") {
                messages.forEach(m => m.delete());
                await message.reply("Please wait for uploads to finalize");
                const ballchasingMetas = await Promise.all(ballchasingUploadPromises);
                ballchasingMetas.forEach(m => message.reply(`Replay URL: ${m.location}`));
                await Promise.all(spacesUploadPromises);
                return [CollectorHelperExitStatus.SUCCESS, "The next step in the process gets called here!"];
            }

            if (message.attachments.size) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const [key, attachment] of message.attachments) {
                    const isReplay = attachment.name?.endsWith(".replay")
                    if (!isReplay) {
                        return [CollectorHelperExitStatus.WAIT, "That does not appear to be a valid replay file."]
                    }

                    if (attachment && attachment.name) {
                        const fileStream = await this.fileStorageService.downloadFile(attachment.url);
                        const buffer = await this.streamService.readableStreamToBuffer(fileStream);

                        spacesUploadPromises.push(this.fileStorageService.uploadFile(buffer, `${directory}/${attachment.name}`, attachment.size));
                        ballchasingUploadPromises.push(this.ballchasingService.uploadReplay(buffer));

                        await message.react("✅");


                        messages.push(message);
                    }
                }
                return [CollectorHelperExitStatus.WAIT];
            } else {
                return [CollectorHelperExitStatus.FAIL, "Please attach a file, or say `continue` to move on"]
            }
        })

        collector.start();
    }
}
