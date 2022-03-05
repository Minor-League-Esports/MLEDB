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

export abstract class FixPlatformIdsCommand {

    @lazyInject(TYPES.PsyonixService) psyonixService: IPsyonixService;
    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordHelperService) dhs : IDiscordHelperService;
    @lazyInject(TYPES.DiscordEmbedService) des:IDiscordEmbedService;
    @lazyInject(TYPES.DiscordClient) client: Client;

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
            verboseDescription: "Adds a fake role to everyone to trigger Guild Member update. Needs to be batched to avoid global rate limits."
        }
    })
    @MLECommand()
    async syncUsers(message: CommandMessage): Promise<void>{
        await this.dhs.getQuickConfirmation(message.author,{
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
                        const members = await mleMain.members.fetch(); //returns a set of Snowflake, GuildMember

                        //defines our servers to sync to. Only these two are cared about.
                        const shortenedServerList = [KnownServers.MLE_LO,KnownServers.MLE_TRYOUT];

                        //for each member
                        for(const member of members){
                            //for each server we want to sync to
                            for (const serverId of shortenedServerList){

                                //set a workspace related to a server. swap it if we're looking at the other one.
                                let workingServer = mleLO;
                                if(serverId === KnownServers.MLE_TRYOUT){
                                    workingServer = mleTryout;
                                }

                                //find the server member in the aux server, we operate using this. Probably a way to reduce the number of api calls here as well, just lazy rn
                                const foundServerMember = await workingServer.members.fetch(member[0]);

                                //move on if we don't find them.
                                if(!foundServerMember){
                                    continue;
                                }

                                //if they've got a nickname, lets make sure its the same one as in the main server
                                if(member[1].nickname) {
                                    await foundServerMember.setNickname(member[1].nickname);
                                }
                                //for each of the main server member's roles
                                member[1].roles.cache.forEach((role: {name:any;}) => {
                                    //does this role exist by name in the auxilary server
                                    const findRole = workingServer.roles.cache.find(r => r.name === role.name);

                                    //if the role exists AND the found server member does not already have the role, then add it.
                                    if (findRole && !foundServerMember.roles.cache.has(findRole.id)){
                                        foundServerMember.roles.add(findRole).catch(()=> this.ls.log(`Could not add ${role.name} to ${member[1].nickname}`));
                                    }
                                });
                            }
                        }
                    } catch (e) {
                        await this.ls.error(e,"SERVER SYNCHRONIZATION ERROR");
                    }
                }
            },
            onCancel: {message: await this.des.getGenericEmbed("Synch Cancelled Due to Error.")},
            onTimeOut: {message: await this.des.getGenericEmbed("Confirmation timed out.")},
            timeout: 1000 * 60 * 5,
            reactOnConfirm:true
        });
    }
}
