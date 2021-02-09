import {EntityName, EventArgs, Subscriber} from "@mikro-orm/core";
import {EventSubscriber} from "@mikro-orm/core/events/EventSubscriber";
import {PlayerAccount} from "./PlayerAccount.type";
import {lazyInject} from "../../../services/inversify.config";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";
import {TYPES} from "../../../services/types";

@Subscriber()
export class PlayerAccountEventSubscriber implements EventSubscriber<PlayerAccount> {
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;

    getSubscribedEntities(): EntityName<PlayerAccount>[] {
        return [PlayerAccount];
    }
    async afterCreate(args: EventArgs<PlayerAccount>): Promise<void> {
        await this.dls.log(
            `
${args.entity.player.name} has added a new account!
Tracker: ${args.entity.tracker}
PlatformId: ${args.entity.platformId}
            `, "New account added!"
        );
    }
    async afterUpdate(args: EventArgs<PlayerAccount>): Promise<void> {
        await this.dls.log(
            `
${args.entity.player.name} has added a new account!
Tracker: ${args.entity.tracker}
PlatformId: ${args.entity.platformId}
            `, "New account added!"
        );
    }
}