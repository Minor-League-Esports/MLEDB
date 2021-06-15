import { EntityName, EventArgs, EventSubscriber, Subscriber } from "@mikro-orm/core";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { ITransactionNotificationService } from "../../../services/Transaction/TransactionNotificationService";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { TeamToCaptain } from "./TeamToCaptain.type";
import { ITransactionUpdateService } from "../../../services/Transaction/TransactionUpdateService";
import { FranchiseStaff } from "../Enums/FranchiseStaff";

@Subscriber()
export class TeamToCaptainEventSubscriber implements EventSubscriber<TeamToCaptain> {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.TransactionNotificationService)
    transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.TransactionUpdateService)
    transactionUpdateService: ITransactionUpdateService;

    getSubscribedEntities(): EntityName<TeamToCaptain>[] {
        return [TeamToCaptain];
    }

    async afterCreate(args: EventArgs<TeamToCaptain>): Promise<void> {
        const entity = await args.em.populate(args.entity, "player");
        const teamEmoji = await this.brandingService.getEmoji(args.entity.team.name);
        await this.transactionNotificationService.sendTransactionNotification(
            `${teamEmoji} <@${entity.player?.discordId}> has become a ${entity.team.name} Captain`
        );
        await this.transactionUpdateService.updatePlayerFranchiseRoles(
            entity.player,
            entity.team,
            FranchiseStaff.CAPTAIN
        );
    }

    async beforeDelete(args: EventArgs<TeamToCaptain>): Promise<void> {
        const entity = await args.em.populate(args.entity, "player");
        const teamEmoji = await this.brandingService.getEmoji(entity.player.team.name);
        await this.transactionNotificationService.sendTransactionNotification(
            `${teamEmoji} <@${entity.player?.discordId}> has stepped down as ${entity.player.team.name} Captain`
        );
        await this.transactionUpdateService.updatePlayerFranchiseRoles(
            entity.player,
            entity.team,
            FranchiseStaff.CAPTAIN
        );
    }
}
