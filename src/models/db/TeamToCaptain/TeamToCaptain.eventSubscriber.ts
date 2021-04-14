import {EntityName, EventArgs, EventSubscriber, Subscriber, wrap} from "@mikro-orm/core";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {ITransactionNotificationService} from "../../../services/Transaction/TransactionNotificationService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {TeamToCaptain} from "./TeamToCaptain.type";

@Subscriber()
export class TeamToCaptainEventSubscriber implements EventSubscriber<TeamToCaptain> {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.TransactionNotificationService) transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    getSubscribedEntities(): EntityName<TeamToCaptain>[] {
        return [TeamToCaptain];
    }

    async afterCreate(args: EventArgs<TeamToCaptain>): Promise<void> {
        const entity = await args.em.populate(args.entity, "player");
        const teamEmoji = await this.brandingService.getEmoji(args.entity.team.name);
        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${entity.player?.discordId}> has become a ${entity.team.name} Captain`);
    }

    async beforeDelete(args: EventArgs<TeamToCaptain>): Promise<void> {
        await wrap(args.entity).init();
        console.log(args.entity);
        const entity = await args.em.populate(args.entity, "player");
        const teamEmoji = await this.brandingService.getEmoji(args.entity.team.name);
        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${entity.player?.discordId}> has stepped down as ${entity.team.name} Captain`);
    }

}
