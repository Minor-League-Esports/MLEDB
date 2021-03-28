import {inject, injectable} from "inversify";
import { RootBallchasingGroup } from "../../models/db/Enums/RootBallchasingGroup";
import {BallchasingUploadResponse, IBallchasingService} from "../Ballchasing/BallchasingService";
import {IFileStorageService} from "../FileStorage/FileStorageService";
import {IStreamService} from "../Stream/StreamService";
import {TYPES} from "../types";


export interface ReplayFileUploadDatas {
    ballchasing: BallchasingUploadResponse;
    cdn: boolean;
}

export interface IReplayFileService {
    uploadReplayFile(fileUrl: string, directory: string, filename: string, filesize: number, type: RootBallchasingGroup): Promise<ReplayFileUploadDatas>;
}

@injectable()
export class ReplayFileService implements IReplayFileService {
    @inject(TYPES.FileStorageService) fileStorageService: IFileStorageService;
    @inject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @inject(TYPES.StreamService) streamService: IStreamService;

    async uploadReplayFile(fileUrl: string, directory: string, filename: string, filesize: number, type: RootBallchasingGroup): Promise<ReplayFileUploadDatas> {
        const fileStream = await this.fileStorageService.downloadFile(fileUrl);
        const buffer = await this.streamService.readableStreamToBuffer(fileStream);

        const datas = await Promise.all([
            this.fileStorageService.uploadFile(buffer, `${directory}/${filename}`, filesize),
            this.ballchasingService.uploadReplay(buffer, type)
        ]);
        return {
            ballchasing: datas[1],
            cdn: datas[0]
        };
    }
}