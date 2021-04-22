import {inject, injectable} from "inversify";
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
import {IDiscordEmbedService} from "../DiscordEmbedService/DiscordEmbedService";


export interface IReplayUploadService {
    upload(command: CommandMessage, isLeagueMatch?: boolean): Promise<SeriesReplay[]>;
}

@injectable()
export class ReplayUploadService implements IReplayUploadService {
    @inject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @inject(TYPES.FileStorageService) fileStorageService: IFileStorageService;
    @inject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @inject(TYPES.StreamService) streamService: IStreamService;
    @inject(TYPES.FixtureService) fixtureService: IFixtureService;
    @inject(TYPES.DiscordEmbedService) des:IDiscordEmbedService;

    upload(command: CommandMessage, isLeagueMatch = false): Promise<SeriesReplay[]> {
        return new Promise<SeriesReplay[]>(async (resolve) => {
            const botEmbed = await this.des.getGenericEmbed("Please upload your files now... you have 5 minutes. Type `continue` when done.");
            const botMessage = await command.reply(botEmbed);
            const collector = new MultiMessageCollectorHelper(command);
            const messages: Message[] = [];
            const uploadDataPromises: Promise<ReplayFileUploadDatas>[] = [];
            let seriesReplays: SeriesReplay[] = [];

            collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {

                if (message.content === "continue") {
                    if(message.deletable){
                        await message.delete();
                    }
                    messages.forEach(m => m.delete());
                    await botMessage.edit( await this.des.getGenericEmbed("Finalizing Replays."));
                    const uploadDatas = await Promise.all(uploadDataPromises);
                    const replayPromises = [];
                    for (const m of uploadDatas) {
                        const rawStats = await this.ballchasingService.getReplayStats(m.ballchasing.id);
                        replayPromises.push(await this.ballchasingService.mapReplayStats(rawStats,isLeagueMatch));
                    }
                    seriesReplays = seriesReplays.concat(replayPromises);
                    return [CollectorHelperExitStatus.SUCCESS];
                }

                if (message.attachments.size) {
                    const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                    for (const attachment of message.attachments.values()) {
                        const isReplay = attachment.name?.endsWith(".replay");
                        if (!isReplay) {
                            await botMessage.edit(await this.des.getGenericEmbed("This does not appear to be a valid replay file"));
                            return [CollectorHelperExitStatus.WAIT];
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
            collector.finally(async () => {
                resolve(seriesReplays);
            });
            await collector.start();
        });

    }


}