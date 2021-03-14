import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Team} from "./Team.type";
import {lazyInject} from "../../../services/inversify.config";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {TYPES} from "../../../services/types";
import {ITransactionNotificationService} from "../../../services/TransactionNotification/TransactionNotificationService";
import {IPlayerService} from "../../../services/Player/PlayerService";

@Subscriber()
export class TeamSubscriber implements EventSubscriber<Team> {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.TransactionNotificationService) transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    getSubscribedEntities(): EntityName<Team>[] {
        return [Team];
    }

    async afterUpdate(args: EventArgs<Team>): Promise<void> {
        const teamBranding = await this.brandingService.getTeamBranding(args.entity.name);

        const staffCheck = async (property: string, name: string) => {
            if(args.changeSet?.payload.hasOwnProperty(property)) {
                if (args.changeSet?.payload?.[property] === undefined) {
                    const oldFm = await this.playerService.getPlayerById(args.changeSet?.originalEntity?.[property] as number);
                    await this.transactionNotificationService.sendTransactionNotification(`${teamBranding.discordEmojiId} <@${oldFm.discordId}> has stepped down as ${args.entity.name} ${name}`);
                } else {
                    const newFm = await this.playerService.getPlayerById(args.changeSet.payload?.[property] as number);
                    await this.transactionNotificationService.sendTransactionNotification(`${teamBranding.discordEmojiId} <@${newFm.discordId}> is now ${name} for the ${args.entity.name}`);
                }
            }
        };

        await staffCheck("franchiseManager", "Franchise Manager");
        await staffCheck("generalManager", "General Manager");
        await staffCheck("doublesAssistantGeneralManager", "Assistant General Manager");
        await staffCheck("standardAssistantGeneralManager", "Assistant General Manager");
    }

}