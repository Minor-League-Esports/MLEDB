import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {IPsyonixService} from "../../../services/Psyonix/PsyonixService";
import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {Platform} from "../../../models/db/Enums/Platform";
import {PlayerAccountInput} from "../../../models/db/PlayerAccount/PlayerAccount.inputs";
import {ILogService} from "../../../services/Log/LogService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {KnownServers} from "../../../models/internal/KnownServers";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ITeamService} from "../../../services/Team/TeamService";
import {ITransactionUpdateService} from "../../../services/Transaction/TransactionUpdateService";
import {ILeagueService} from "../../../services/League/LeagueService";
import {League} from "../../../models/db/Enums/League";
import {Role} from "discord.js";

export abstract class FixPlatformIdsCommand {

    @lazyInject(TYPES.PsyonixService) psyonixService: IPsyonixService;
    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.PlayerService) playerService : IPlayerService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.TransactionUpdateService) transactionUpdateService: ITransactionUpdateService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;

    @Command("syncPlatformIds")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Syncs `platformIds` for console players to `userNames` received from Psyonix",
        documentation: {
            verboseDescription: "Currently, when console players report accounts using a tracker link, we grab their userName from the end of the URL and set that as their platformId. This means that the userName can have any capitalization and still work in the URL, but Psyonix uses only the correct capitalization. This command takes all of our console (non-Steam) player accounts, asks Psyonix for the skill information for that account, and then sets that player's platformId to whatever Psyonix gave us (using the \"correct\" capitalization that their console username has)."
        }
    })
    @MLECommand()
    async syncPlatformIds(message: CommandMessage): Promise<void> {
        await this.ls.log("Syncing platformIds", message.author.tag, message.url);

        // Get all accounts for non-Steam platforms
        const accountsByPlatform = {
            [Platform.PS4]: await this.playerAccountService.getPlayerAccountsByPlatform(Platform.PS4),
            [Platform.XBOX]: await this.playerAccountService.getPlayerAccountsByPlatform(Platform.XBOX),
            [Platform.EPIC]: await this.playerAccountService.getPlayerAccountsByPlatform(Platform.EPIC)
        };

        for (const entry of Object.entries(accountsByPlatform)) {
            const [platform, accounts] = entry;

            for (const account of accounts) {
                const currPlatformId = account.platformId;

                // Hit Psyonix API one-by-one per account because their API is fucking terrible
                let response;
                try {
                    response = await this.psyonixService.getResponseByPlayerAccounts(platform as Platform, [account]);
                    if (!response.users || !response.users.length) throw new Error();
                } catch (err) {
                    await this.ls.log(`Getting Psyonix user for platformId=\`${currPlatformId}\` failed`);
                    continue;
                }
                if (response.users.length > 1) throw new Error("Psyonix API returned more than 1 user when we gave it 1 account, something is wrong");

                const psyonixUserName = response.users[0].userName;

                // If our platformId matches what Psyonix has, we don't need to fix anything, so skip
                if (currPlatformId === psyonixUserName) continue;

                // Find player ignoring case
                const player = await this.playerAccountService.getPlayerAccountByPlatformId(psyonixUserName, true);

                // Set platformId to Psyonix userName
                const input = new PlayerAccountInput();
                Object.assign(input, player);
                input.platformId = psyonixUserName;

                await this.playerAccountService.updatePlayerAccount(input, player.id);
            }
        }
    }

    @Command("syncUsers")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Syncs Roles and Nickname Across MLE Main, RL LO, and Tryout Server.",
        documentation: {
            verboseDescription: "Takes every single MLE member then checks and syncs across the LO and Tryout Servers. Not to be used without informing all Admins."
        }
    })
    @MLECommand()
    async syncUsers(message: CommandMessage): Promise<void> {
        await this.dhs.getQuickConfirmation(message.author, {
            init: {message: await this.des.getGenericEmbed("Confirm that you would like to actually sync all users nicknames and roles. **THIS IS AN INTENSIVE OPERATION**")},
            onConfirm: {
                message: await this.des.getGenericEmbed("Users Synchronized Successfully"),
                loadingMessage: await this.des.getGenericEmbed("Synchronizing Users."),
                callback: async () => {
                    try { //actual logic begins here

                        //get all guild objects to avoid extraneous loop API calls
                        const mleMain = await this.client.guilds.fetch(KnownServers.MLE_MAIN);
                        const mleLO = await this.client.guilds.fetch(KnownServers.MLE_LO);
                        const mleTryout = await this.client.guilds.fetch(KnownServers.MLE_TRYOUT);

                        //get all MLE Main Members
                        const mainMembers = await mleMain.members.fetch(); //returns a set of Snowflake, GuildMember
                        const loMembers = await mleLO.members.fetch();
                        const tryoutMembers = await mleTryout.members.fetch();

                        const mainToLOMemberList = loMembers.intersect(mainMembers);
                        const mainToTryoutMemberList = tryoutMembers.intersect(mainMembers);

                        //defines our servers to sync to. Only these two are cared about.

                        for (const mainServerMember of mainToLOMemberList) {

                            const foundServerMember = loMembers.get(mainServerMember[0]);

                            if (!foundServerMember) {
                                continue;
                            }

                            if (mainServerMember[1].nickname && mainServerMember[1].nickname !== foundServerMember.nickname) {
                                await foundServerMember.setNickname(mainServerMember[1].nickname).catch(()=>this.ls.error(`Can't add ${foundServerMember.nickname} nickname in Tryout Server)`));
                            }

                            await Promise.all(mainServerMember[1].roles.cache.map((role: { name: any; }) => {
                                //does this role exist by name in the auxilary server
                                const findRole = mleLO.roles.cache.find(r => r.name === role.name);

                                //if the role exists AND the found server member does not already have the role, then add it.
                                if (findRole && !foundServerMember.roles.cache.has(findRole.id)) {
                                    return foundServerMember.roles.add(findRole).catch(() => this.ls.error(`Could not add ${role.name} to ${mainServerMember[1].nickname} in LO SERVER`));
                                }
                            }));

                        }

                        await this.ls.warn("LO DONE!", "PART 1 COMPLETED");

                        for (const mainServerMember of mainToTryoutMemberList) {
                            const foundServerMember = tryoutMembers.get(mainServerMember[0]);
                            if (!foundServerMember) {
                                continue;
                            }
                            if (mainServerMember[1].nickname && mainServerMember[1].nickname !== foundServerMember.nickname) {
                                await foundServerMember.setNickname(mainServerMember[1].nickname).catch(()=>this.ls.error(`Can't add ${foundServerMember.nickname} nickname in Tryout Server)`));
                            }
                            await Promise.all(mainServerMember[1].roles.cache.map((role: { name: any; }) => {
                                //does this role exist by name in the auxilary server
                                const findRole = mleTryout.roles.cache.find(r => r.name === role.name);

                                //if the role exists AND the found server member does not already have the role, then add it.
                                if (findRole && !foundServerMember.roles.cache.has(findRole.id)) {
                                    return foundServerMember.roles.add(findRole).catch(() => this.ls.error(`Could not add ${role.name} to ${mainServerMember[1].nickname} in Tryout Server`));
                                }
                            }));
                        }
                        await this.ls.warn("TRYOUT DONE!", "PART 2 COMPLETED");

                    } catch (e) {
                        await this.ls.error(e, "SERVER SYNCHRONIZATION ERROR");
                    }
                }
            },
            onCancel: {message: await this.des.getGenericEmbed("Synchronization Cancelled Due to Error.")},
            onTimeOut: {message: await this.des.getGenericEmbed("Confirmation timed out.")},
            timeout: 1000 * 60 * 5,
            reactOnConfirm: true
        });
    }

    @Command("databasesync")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("databasesync", 30)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Dont run this command. Only Adi or Ondo should do this.",
        documentation: {
            verboseDescription: "Syncs users nicknames and roles to the db standard. Again. If you are not Adi or Ondo, please do not touch this command with a x where x is an element of the real numbers set foot pole."
        }
    })
    @MLECommand()
    async databasesync(command:CommandMessage):Promise<void>{
        
        const mleMain = await this.client.guilds.fetch(KnownServers.MLE_MAIN);
        const members = await mleMain.members.fetch();

        for (const member of members.values()) {
            try{
                await this.ls.log(`${member.displayName} is doing something`);
                const player = await this.playerService.getPlayerByDiscordId(member.id,true);

                const listOfTeams = await this.teamService.getAllTeams();
                const rolesForTeams: Role[] = [];
                await Promise.all(listOfTeams.map(async team => {
                    const roles = await this.transactionUpdateService.getDiscordTeamRoles(member, team);
                    rolesForTeams.push(...roles);
                }));

                const listOfLeagues = [League.FOUNDATION, League.ACADEMY, League.CHAMPION, League.MASTER, League.PREMIER];
                const rolesForLeagues: Role[] = [];
                listOfLeagues.forEach(league => {
                    const role = mleMain.roles.cache.find(r => r.name.toUpperCase() === league);
                    if (role) rolesForLeagues.push(role);
                    else this.ls.warn(`Database syncer command could not find the role for league: ${league}`);
                });

                const allRoles = rolesForTeams.concat(rolesForLeagues);

                if (player.team.name.toLowerCase() === "fp") {
                    const rolesToTake = allRoles.filter(r => member.roles.cache.has(r.id));

                    await Promise.all(rolesToTake.map(r => member.roles.remove(r))).catch(() => {
                        this.ls.warn("Database syncer failed to remove a role");
                    });
                } else {
                    const playerTeamRoles = await this.transactionUpdateService.getDiscordTeamRoles(member, player.team);
                    const playerLeagueRole = rolesForLeagues.find(r => r.name.toUpperCase() === player.league);
                    if (!playerLeagueRole) continue;

                    const correctRoles = [...playerTeamRoles, playerLeagueRole];

                    const rolesToGive = correctRoles.filter(r => !member.roles.cache.has(r.id));
                    const rolesToTake = allRoles.filter(r => member.roles.cache.has(r.id) && !correctRoles.some(rr => rr.id === r.id));

                    await Promise.all(rolesToTake.map(r => member.roles.remove(r))).catch(() => {
                        this.ls.warn("Database syncer failed to remove a role");
                    });
                    await Promise.all(rolesToGive.map(r => member.roles.add(r))).catch(() => {
                        this.ls.warn("Database syncer failed to add a role");
                    });
                }
            } catch {
                continue;
            }
        }
        await command.reply("It is done. Hopefully you don't ever need this again.");
    }
}
