import {injectable} from "inversify";


export interface IStreamService {
    readableStreamToBuffer(input: NodeJS.ReadableStream): Promise<Buffer>
}

@injectable()
export class StreamService implements IStreamService {
    readableStreamToBuffer(input: NodeJS.ReadableStream): Promise<Buffer> {
        // if(!(input instanceof ReadableStream)) throw new Error("Input is wrong!")
        return new Promise(async resolve => {
            const output: any[] = [];
            input.on('data', (d) => {
                output.push(d);
            });
            input.on('end', () => {
                resolve(Buffer.concat(output))
            })
        })
    }
}