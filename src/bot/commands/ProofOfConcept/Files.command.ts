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


export abstract class FilesCommand {
    @lazyInject(TYPES.FileStorageService) fileStorageService: IFileStorageService;

    @Command("upload")
    @Infos({
        authTier:AuthenticationTier.FRANCHISE_STAFF,
        description:"Upload Files",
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
                        await this.fileStorageService.uploadFile(fileStream, `${directory}/${attachment.name}`, attachment.size);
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
        authTier:AuthenticationTier.ADMIN,
        description:"Lists all files in bucket",
    })
    @MLECommand()
    async bucketDebug(command: CommandMessage) {
        let reply: string;
        reply = await this.fileStorageService.listAllFiles();
        await command.reply(`\n\`${reply.split(/<(?=[^/])/).join("\n<")}\``)

    }
}
