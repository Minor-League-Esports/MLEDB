import {MikroORM, RequestContext} from "@mikro-orm/core";
import {lazyInject} from "../../services/inversify.config";
import {GuardFunction} from "@typeit/discord";
import {TYPES} from "../../services/types";

class RequestContextGuardWrapper {
    @lazyInject(TYPES.ORM) orm: MikroORM

    Guard: GuardFunction = async (a, b, next) => {

        return new Promise<any>(resolve => {
            const wrappedFunction = async () => {
                const _output = await next();
                resolve(_output);
            };
            RequestContext.create(this.orm.em, wrappedFunction);
        });

    }
}

const x = new RequestContextGuardWrapper();

export const RequestContextGuard = x.Guard.bind(x);
