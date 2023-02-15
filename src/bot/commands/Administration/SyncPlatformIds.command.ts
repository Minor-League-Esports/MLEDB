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
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ITeamService} from "../../../services/Team/TeamService";
import {ITransactionUpdateService} from "../../../services/Transaction/TransactionUpdateService";
import {ILeagueService} from "../../../services/League/LeagueService";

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
}