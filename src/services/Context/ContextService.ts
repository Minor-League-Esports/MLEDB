import {injectable} from "inversify";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const createNamespace = require("cls-hooked").createNamespace;

export interface IContextService {

    runInContext(func: CallableFunction): Promise<void>;

    set(name: string, value: any): Promise<void>;

    get(name: string): Promise<any>;
}

const namespace = createNamespace("MLEDB");

@injectable()
export class ContextService implements IContextService {

    async runInContext(func: CallableFunction): Promise<void> {

        return new Promise( (resolve, reject) => {
            const wrappedFunction = async (a: any) => {
                console.log(a);
                try {
                    const output = await func();
                    resolve(output);
                } catch(e) {
                    reject(e);
                }
            };
            namespace.runPromise(wrappedFunction);
        });
    }

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    async set(name: string, value: any): Promise<void> {
        await namespace.set(name, value);
    }

    async get(name: string): Promise<any> {
        try{
            return await namespace.get(name);
        }catch(e){
            return undefined;
        }
    }

}