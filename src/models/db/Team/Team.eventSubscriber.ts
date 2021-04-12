import {EntityName, EventArgs, EventSubscriber, MikroORM, RequestContext, Subscriber} from "@mikro-orm/core";
import {Team} from "./Team.type";
import {lazyInject} from "../../../services/inversify.config";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {TYPES} from "../../../services/types";
import {ITransactionNotificationService} from "../../../services/Transaction/TransactionNotificationService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IContextService} from "../../../services/Context/ContextService";
import {ITeamService} from "../../../services/Team/TeamService";
import {ILogService} from "../../../services/Log/LogService";
import { ITransactionUpdateService } from "../../../services/Transaction/TransactionUpdateService";
import { stringToPosition } from "../Enums/FranchiseStaff";

@Subscriber()
export class TeamSubscriber implements EventSubscriber<Team> {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.TransactionNotificationService) transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.TransactionUpdateService) transactionUpdateService: ITransactionUpdateService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ContextService) contextService: IContextService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.LogService) ls: ILogService;

    getSubscribedEntities(): EntityName<Team>[] {
        return [Team];
    }

    async beforeUpdate(args: EventArgs<Team>): Promise<void> {
        // Store the existing team first, do this in a request context to ensure we get a *fresh* copy from the database, unmodified, with the items that we need populated
        // Wrap in a promise to prevent racing
        await new Promise<void>(resolve =>  {
            RequestContext.create(this.orm.em, async () => {
                await this.contextService.set(`PreUpdateTeam:${args.entity.name}`, await this.teamService.getTeamByName(args.entity.name, ["franchiseManager","generalManager","doublesAssistantGeneralManager","standardAssistantGeneralManager","prSupport"]));
                resolve();
            });
        });
    }

    async afterUpdate(args: EventArgs<Team>): Promise<void> {
        const teamEmoji = await this.brandingService.getEmoji(args.entity.name);
        if(!args.changeSet || !args.changeSet.payload) {
            // We know that there are no changes here, so we don't need to care
            await this.ls.log("No changeset or payload found, skipping afterUpdate.");
            return;
        }
        const originalTeam = await this.contextService.get(`PreUpdateTeam:${args.entity.name}`);

        const newTeam = args.entity as any;
        const staffCheck = async (property: string, name: string) => {
            const oldStaffId = originalTeam?.[property]?.id ?? originalTeam?.[property];
            const newStaffId = newTeam?.[property]?.id ?? newTeam?.[property];
            await this.ls.log(originalTeam?.[property], String(newTeam[property]));

            if (oldStaffId !== newStaffId) {
                const newStaff = newTeam?.[property];
                const oldStaff = originalTeam?.[property];
                const staff = stringToPosition(name);
                // If there is a change
                if (oldStaff) {
                    // staff position unoccupied -> somebody stepped down
                    const oldFm = await this.playerService.getPlayerById(oldStaff);
                    await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${oldFm.discordId}> has stepped down as ${args.entity.name} ${name}`);
                    await this.transactionUpdateService.updatePlayerFranchiseRoles(oldFm, originalTeam, staff);
                }
                if (newStaff) {
                    // new staff position filled
                    const newFm = await this.playerService.getPlayerById(newStaff);
                    await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${newFm.discordId}> is now ${name} for the ${args.entity.name}`);
                    await this.transactionUpdateService.updatePlayerFranchiseRoles(newFm, originalTeam, staff);
                }
            }
        };

        await staffCheck("franchiseManager", "Franchise Manager");
        await staffCheck("generalManager", "General Manager");
        await staffCheck("doublesAssistantGeneralManager", "Assistant General Manager");
        await staffCheck("standardAssistantGeneralManager", "Assistant General Manager");
    }
}