import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {SeriesReplay} from "./SeriesReplay.type";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IContextService} from "../../../services/Context/ContextService";
import {ILogService} from "../../../services/Log/LogService";

@Subscriber()
export class SeriesReplayEventSubscriber implements EventSubscriber<SeriesReplay> {
    @lazyInject(TYPES.ContextService) contextService: IContextService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    getSubscribedEntities(): EntityName<SeriesReplay>[] {
        return [SeriesReplay];
    }

    async beforeCreate(args: EventArgs<SeriesReplay>): Promise<void> {
        await this.ls.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
        await this.ls.log(args.entity);
        await this.ls.log(this.contextService.get("scrim-state"));
        await this.ls.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
    }
}