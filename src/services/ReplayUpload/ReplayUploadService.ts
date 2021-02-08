import {inject,injectable} from "inversify";
import {TYPES} from "../types";
import {IReplayFileService, ReplayFileUploadDatas} from "../ReplayFile/ReplayFileService";
import {IFileStorageService} from "../FileStorage/FileStorageService";
import {IBallchasingService} from "../Ballchasing/BallchasingService";
import {IStreamService} from "../Stream/StreamService";
import {IFixtureService} from "../Fixture/FixtureService";
import {CommandMessage} from "@typeit/discord";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper
} from "../../bot/helpers/CollectorHelpers";
import {Message} from "discord.js";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";


export interface IReplayUploadService {
    upload(command:CommandMessage):Promise<SeriesReplay[]>;
}

@injectable()
export class ReplayUploadService implements IReplayUploadService {
    @inject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @inject(TYPES.FileStorageService) fileStorageService: IFileStorageService;
    @inject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @inject(TYPES.StreamService) streamService: IStreamService;
    @inject(TYPES.FixtureService) fixtureService: IFixtureService;

    upload(command:CommandMessage): Promise<SeriesReplay[]> {
        return new Promise<SeriesReplay[]>(async (resolve) => {
            await command.reply("Please upload your files now... you have 5 minutes. Type `continue` when done.");
            const collector = new MultiMessageCollectorHelper(command);
            const messages: Message[] = [];
            const uploadDataPromises: Promise<ReplayFileUploadDatas>[] = [];
            let seriesReplays: SeriesReplay[] = [];

            collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {

                if (message.content === "continue") {
                    messages.forEach(m => m.delete());
                    await message.reply("Please wait for uploads to finalize");
                    const uploadDatas = await Promise.all(uploadDataPromises);
                    const replayPromises =  await Promise.all(uploadDatas.map(async m=> {
                        //await message.reply(`Replay URL: ${m.ballchasing.location}`);
                        console.log("potato");
                        const rawStats = await this.ballchasingService.getReplayStats(m.ballchasing.id);
                        return await this.ballchasingService.mapReplayStats(rawStats);
                    }));
                    seriesReplays = seriesReplays.concat(replayPromises);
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
            collector.finally(()=>{
                resolve(seriesReplays);
            });
            collector.start();
        });

    }


}