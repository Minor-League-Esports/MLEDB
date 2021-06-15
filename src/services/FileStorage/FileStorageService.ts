import { injectable } from "inversify";
import { ListBucketsCommand, ListObjectsCommand, PutObjectCommand, S3 } from "@aws-sdk/client-s3";
import axios from "axios";

export interface IFileStorageService {
    uploadFile(input: Buffer, filename: string, size: number): Promise<boolean>;

    listAllFiles(): Promise<string>;

    listAllBuckets(): Promise<string>;

    downloadFile(url: string): Promise<NodeJS.ReadableStream>;
}

@injectable()
export class FileStorageService implements IFileStorageService {
    region = "nyc3";
    s3: S3;

    constructor() {
        this.s3 = new S3({
            region: "nyc3",
            endpoint: {
                protocol: "https",
                hostname: "nyc3.digitaloceanspaces.com",
                path: "",
            },
            credentials: {
                secretAccessKey: process.env.file_token_secret ?? "",
                accessKeyId: process.env.file_token ?? "",
            },
        });
    }

    async uploadFile(input: Buffer, filename: string, size: number): Promise<boolean> {
        try {
            await this.s3.send(
                new PutObjectCommand({
                    Body: input,
                    Bucket: process.env.file_bucket,
                    Key: filename,
                    ContentLength: size,
                })
            );
            return true;
        } catch (e) {
            console.error(e);
            return false;
        }
    }

    async listAllFiles(): Promise<string> {
        const files = await this.s3.send(new ListObjectsCommand({ Bucket: process.env.file_bucket }));
        return files.Contents?.map(f => f.Key).join("\n") ?? "";
    }

    async listAllBuckets(): Promise<string> {
        const buckets = await this.s3.send(new ListBucketsCommand({}));
        return buckets.Buckets?.map(b => b.Name).join("\n") ?? "";
    }

    async downloadFile(url: string): Promise<NodeJS.ReadableStream> {
        const response = await axios({
            url,
            responseType: "stream",
            method: "get",
        });

        if (response.status < 400) {
            if (response.data === null) {
                throw new Error(`No attachment found on url: ${url}`);
            }
            return response.data;
        } else {
            throw new Error(`Unexpected response ${response.status}`);
        }
    }
}
