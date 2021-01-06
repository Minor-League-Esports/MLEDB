import { injectable } from "inversify";

export interface IArrayHelperService {
    splitArrayUpTo(array: Array<any>, num?: number): Promise<Array<Array<any>>>;
}

@injectable()
export class ArrayHelperService {
    /**
     * Split an array into smaller arrays up to num in length, and return a new array populated with them.
     */
    async splitArrayUpTo(array: Array<any>, num: number = 100) {
        const arr = [];
        while (array.length > 0) { arr.push(array.splice(0, num)); }
        return arr;
    }
}