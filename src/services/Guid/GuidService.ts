import { injectable } from "inversify";
import { v4 as uuidv4 } from "uuid";

export interface IGuidService {
    generateGuid(): Promise<string>;
}

@injectable()
export class GuidService implements IGuidService {
    async generateGuid(): Promise<string> {
        return uuidv4();
    }
}