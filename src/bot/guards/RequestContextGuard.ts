import { MikroORM, RequestContext } from "@mikro-orm/core";
import { lazyInject } from "../../services/inversify.config";
import { GuardFunction } from "@typeit/discord";
import { TYPES } from "../../services/types";
import { IContextService } from "../../services/Context/ContextService";

class RequestContextGuardWrapper {
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.ContextService) cs: IContextService;

    Guard: GuardFunction = async (a, b, next) => {
        return new Promise<any>(resolve => {
            const wrappedFunction = async () => {
                const _output = await next();
                resolve(_output);
            };

            const namespaceFunction = async () => await this.cs.runInContext(wrappedFunction);

            RequestContext.create(this.orm.em, namespaceFunction);
        });
    };
}

const x = new RequestContextGuardWrapper();

export const RequestContextGuard = x.Guard.bind(x);
