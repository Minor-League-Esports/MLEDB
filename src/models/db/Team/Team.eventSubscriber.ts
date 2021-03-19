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
        console.log("||||||||||||||||||||||||||||||||||||||||||");
        console.log("||||||||||||||||||||||||||||||||||||||||||");
        console.log("||||||||||||||||||||||||||||||||||||||||||");
        console.trace();

        const teamEmoji = await this.brandingService.getEmoji(args.entity.name);
        const staffCheck = async (property: string, name: string) => {
            if (args.changeSet?.payload.hasOwnProperty(property)) {
                const newStaff = args.changeSet?.payload?.[property];
                const oldStaff = args.changeSet?.originalEntity?.[property];

                console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
                console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
                console.log(args.changeSet?.payload);
                console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
                console.log(args.changeSet?.originalEntity);
                console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
                console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");

                // If there is a change
                if (newStaff !== oldStaff) {
                    if (newStaff && oldStaff) {
                        // trying to assign a staff position when its already occupied
                    } else if (newStaff && !oldStaff) {
                        // new staff position filled
                        const newFm = await this.playerService.getPlayerById(args.changeSet.payload?.[property] as number);
                        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${newFm.discordId}> is now ${name} for the ${args.entity.name}`);
                    } else if (!newStaff && oldStaff) {
                        // staff position unoccupied -> somebody stepped down
                        const oldFm = await this.playerService.getPlayerById(args.changeSet?.originalEntity?.[property] as number);
                        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${oldFm.discordId}> has stepped down as ${args.entity.name} ${name}`);
                    } else { // both undefined/null
                        // staff position was unoccupied, and is still unoccupied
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