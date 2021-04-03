import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {Team} from "./Team.type";
import {lazyInject} from "../../../services/inversify.config";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {TYPES} from "../../../services/types";
import {ITransactionNotificationService} from "../../../services/Transaction/TransactionNotificationService";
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
        const teamEmoji = await this.brandingService.getEmoji(args.entity.name);
        if(!args.changeSet || !args.changeSet.payload) {
            // We know that there are no changes here, so we don't need to care
            console.log("No changeset or payload found, skipping afterUpdate.");
            return;
        }
        const originalTeam = args.changeSet?.originalEntity;
        const newTeam = args.entity as any;
        const staffCheck = async (property: string, name: string) => {
            if (originalTeam?.[property] !== newTeam[property] && originalTeam?.hasOwnProperty(property) && newTeam.hasOwnProperty(property)) {
                const newStaff = newTeam?.[property];
                const oldStaff = originalTeam?.[property];
                // If there is a change
                if (newStaff !== oldStaff) {
                    if (newStaff) {
                        // new staff position filled
                        const newFm = await this.playerService.getPlayerById(newStaff);
                        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${newFm.discordId}> is now ${name} for the ${args.entity.name}`);
                    }
                    if (oldStaff) {
                        // staff position unoccupied -> somebody stepped down
                        const oldFm = await this.playerService.getPlayerById(oldStaff);
                        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${oldFm.discordId}> has stepped down as ${args.entity.name} ${name}`);
                    }
                }
            }
        };

        await staffCheck("franchiseManager", "Franchise Manager");
        await staffCheck("generalManager", "General Manager");
        await staffCheck("doublesAssistantGeneralManager", "Assistant General Manager");
        await staffCheck("standardAssistantGeneralManager", "Assistant General Manager");
    }
}