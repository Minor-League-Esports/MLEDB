import { EntityName, EventArgs, Subscriber } from "@mikro-orm/core";
import { EventSubscriber } from "@mikro-orm/core/events/EventSubscriber";
import { PlayerAccount } from "./PlayerAccount.type";
import { lazyInject } from "../../../services/inversify.config";
import { ILogService } from "../../../services/Log/LogService";
import { TYPES } from "../../../services/types";

@Subscriber()
export class PlayerAccountEventSubscriber implements EventSubscriber<PlayerAccount> {
    @lazyInject(TYPES.LogService) ls: ILogService;

    getSubscribedEntities(): EntityName<PlayerAccount>[] {
        return [PlayerAccount];
    }
    async afterCreate(args: EventArgs<PlayerAccount>): Promise<void> {
        await this.ls.log(
            `
${args.entity.player.name} has added a new account!
Tracker: ${args.entity.tracker}
PlatformId: ${args.entity.platformId}
            `,
            "New account added!"
        );
    }
    async afterUpdate(args: EventArgs<PlayerAccount>): Promise<void> {
        await this.ls.log(
            `
${args.entity.player.name} has updated an account.
Tracker: ${args.entity.tracker}
PlatformId: ${args.entity.platformId}
            `,
            "Account updated."
        );
    }
}
