import { EntityName, EventArgs, EventSubscriber, MikroORM, RequestContext, Subscriber } from "@mikro-orm/core";
import { Player } from "./Player.type";
import { PlayerHistory } from "../PlayerHistory/PlayerHistory.type";
import { Role } from "../Enums/Role";
import { IRosterLockService } from "../../../services/RosterLock/RosterLockService";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { GraphQLError } from "graphql";
import { ITransactionNotificationService } from "../../../services/Transaction/TransactionNotificationService";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { League } from "../Enums/League";
import { ITeamService } from "../../../services/Team/TeamService";
import { Client } from "@typeit/discord";
import { ILogService } from "../../../services/Log/LogService";
import { IFranchiseStaffService } from "../../../services/FranchiseStaff/FranchiseStaffService";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { ITransactionUpdateService } from "../../../services/Transaction/TransactionUpdateService";
import { IPlayerService } from "../../../services/Player/PlayerService";

@Subscriber()
export class PlayerSubscriber implements EventSubscriber<Player> {
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;
    @lazyInject(TYPES.TransactionNotificationService)
    transactionNotificationService: ITransactionNotificationService;
    @lazyInject(TYPES.TransactionUpdateService)
    transactionUpdateService: ITransactionUpdateService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.FranchiseStaffService)
    franchiseStaffService: IFranchiseStaffService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    getSubscribedEntities(): EntityName<Player>[] {
        return [Player];
    }

    async beforeUpdate(args: EventArgs<Player>): Promise<void> {
        const special_teams = await this.teamService.getMetaTeams();
        if (special_teams.some(t => t.name === args.entity.team.name)) {
            args.entity.role = Role.NONE;
        }
        const deprecated_roles = [Role.ReserveA, Role.ReserveB, Role.ReserveC];
        if (deprecated_roles.includes(args.entity.role)) {
            throw new GraphQLError("Reserve Roles have been deprecated and new reserves may not be signed.");
        }

        // moved this to beforeUpdate because for some reason, oldTeam was null in afterUpdate
        // it is not null here
        if (
            args?.changeSet?.payload?.team &&
            args.changeSet?.originalEntity?.team &&
            args.changeSet?.originalEntity?.team !== args?.changeSet?.payload?.team
        ) {
            // Unassign player from staff positions on their old team
            const oldTeamName = args.changeSet?.originalEntity?.team;
            const oldTeam = await this.teamService.getTeamByName(oldTeamName, ["branding"]);

            RequestContext.create(this.orm.em, async () => {
                await this.franchiseStaffService.removePlayerFromFranchiseStaff(args.entity, oldTeam);
            });
        }

        if (args.changeSet?.payload.team) {
            const originalTeamName = await new Promise<string>(resolve => {
                RequestContext.create(this.orm.em, async () => {
                    resolve((await this.playerService.getPlayerById(args.entity.id, ["team"])).team.name);
                });
            });
            const newTeam = args.entity?.team;

            const newTeamName = newTeam?.name ?? newTeam;

            // Team name is required for players, if it is undefined, we probably don't care?
            if (originalTeamName !== newTeamName) {
                await this.ls.log({
                    payloadTeam: args?.changeSet?.payload.team,
                    originalEntityTeam: args?.changeSet.originalEntity?.team,
                });

                if (
                    (await this.rosterLockService.isRosterLocked()) &&
                    !special_teams.some(t => t.name === newTeamName)
                ) {
                    throw new GraphQLError("Roster is currently locked so this operation cannot be performed");
                }
            }
        }
    }

    async afterUpdate(args: EventArgs<Player>): Promise<void> {
        const history = PlayerHistory.create(args.entity);
        const em = args.em.fork(false, false);
        em.nativeInsert(history);

        const playerDiscordId = args.changeSet?.originalEntity?.discordId;
        const oldTeamName = args.changeSet?.originalEntity?.team;

        if (
            args?.changeSet?.payload?.team &&
            args.changeSet?.originalEntity?.team &&
            args.changeSet?.originalEntity?.team !== args?.changeSet?.payload?.team
        ) {
            // Team has changed
            const newTeamName = args.changeSet.payload.team;
            const newTeam = await this.teamService.getTeamByName(newTeamName, ["branding"]);

            // Unassign player from staff positions on their old team
            const oldTeam = await this.teamService.getTeamByName(oldTeamName, ["branding"]);

            await this.transactionUpdateService.updatePlayerName(args.entity, newTeam);
            await this.transactionUpdateService.updatePlayerRoles(args.entity, newTeam, oldTeam);

            const message = await this.transactionNotificationService.getTransactionVerbiage(
                args.entity,
                oldTeam,
                newTeam
            );
            await this.transactionNotificationService.sendTransactionNotification(message);
        }

        if (
            args?.changeSet?.payload?.league &&
            args?.changeSet?.originalEntity?.league &&
            args?.changeSet?.payload?.league !== args?.changeSet?.originalEntity?.league
        ) {
            const oldLeague: League = args.changeSet?.originalEntity?.league;

            const oldLeagueEmoji = await this.brandingService.toLeagueEmoji(oldLeague);
            const oldTeamEmoji: string = await this.brandingService.getEmoji(oldTeamName);
            // League has changed
            const newLeague: League = args.changeSet?.entity.league;
            const newLeagueEmoji = await this.brandingService.toLeagueEmoji(newLeague);
            await this.transactionNotificationService.sendTransactionNotification(
                `${oldLeagueEmoji}${newLeagueEmoji}${oldTeamEmoji} <@${playerDiscordId}> has moved from ${oldLeagueEmoji} to ${newLeagueEmoji}`
            );

            const mainServer = await this.dhs.getMainServer();
            const member = mainServer.member(args.entity.discordId);
            if (!member) {
                await this.ls.warn(
                    `Player ${args.entity.name} not found in server ${mainServer.name}!`,
                    "Error updating player league roles!"
                );
            } else {
                // Remove old league
                const oldLeagueRoleName = `${await this.brandingService.toProperCase(oldLeague)} League`;
                const oldLeagueRole = mainServer.roles.cache.find(r => r.name === oldLeagueRoleName);
                if (!oldLeagueRole) {
                    await this.ls.warn(
                        `Role ${oldLeagueRoleName} not found in server ${mainServer.name}!`,
                        "Error updating player league roles!"
                    );
                } else {
                    if (member.roles.cache.has(oldLeagueRole.id)) {
                        await member.roles.remove(oldLeagueRole);
                    }
                }
                // Add new league
                const newLeagueRoleName = `${await this.brandingService.toProperCase(newLeague)} League`;
                const newLeagueRole = mainServer.roles.cache.find(r => r.name === newLeagueRoleName);
                if (!newLeagueRole) {
                    await this.ls.warn(
                        `Role ${newLeagueRoleName} not found in server ${mainServer.name}!`,
                        "Error updating player league roles!"
                    );
                } else {
                    await member.roles.add(newLeagueRole);
                }
            }
        }
    }
}
