import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IFileStorageService} from "../../../services/FileStorage/FileStorageService";
import {IBallchasingService} from "../../../services/Ballchasing/BallchasingService";
import {IStreamService} from "../../../services/Stream/StreamService";
import {IReplayFileService, ReplayFileUploadDatas} from "../../../services/ReplayFile/ReplayFileService";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper
} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";


export abstract class ReplayUploadCommand{
    @lazyInject(TYPES.FileStorageService) fileStorageService: IFileStorageService;
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.StreamService) streamService: IStreamService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;

    @Command("replays")
    @Guard(AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER))
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Uploads a Replay File. Takes channel it is posted in for context."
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

                await Promise.all(uploadDatas.map(async m=> {
                    await message.reply(`Replay URL: ${m.ballchasing.location}`);
                    //const rawStats = await this.ballchasingService.getReplayStats(m.ballchasing.id);
                }));

                return [CollectorHelperExitStatus.SUCCESS, "The next step in the process gets called here!"];
            }

            if (message.attachments.size) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const attachment of message.attachments.values()) {
                    const isReplay = attachment.name?.endsWith(".replay");
                    if (!isReplay) {
                        return [CollectorHelperExitStatus.WAIT, "That does not appear to be a valid replay file."];
                    }
                    if (attachment && attachment.name) { //uploading here.
                        uploadDataPromises.push(this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size));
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