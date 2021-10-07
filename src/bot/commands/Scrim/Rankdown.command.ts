import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IEloService} from "../../../services/Elo/EloService";
import {IEloDbService} from "../../../services/Elo/EloDbService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ILeagueService} from "../../../services/League/LeagueService";
import {IEloWorkerService} from "../../../services/Elo/EloWorkerService";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {League} from "../../../models/db/Enums/League";
import {CollectorHelperExitStatus, MultiMessageCollectorHelper} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";
import {Unicode} from "../../../models/db/Enums/Unicode";

export abstract class RankdownCommand{
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.DiscordEmbedService) embedService: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.EloWorkerService) ews: IEloWorkerService;

    @Command("rankdown")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("rankdown", 10)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Accept a rank down if you are eligible",
        documentation: {
            verboseDescription: "If you have received a notification that you are eligible to rank down, use this command to execute the rank down. This rank down will be **immediate**, and you will be unable to play any more MLE matches in the current week",
        }
    })
    async rankdown(command: CommandMessage): Promise<void> {
        const playerDiscordId = command.author.id;
        const player = await this.playerService.getPlayerByDiscordId(playerDiscordId);
        const playerHasNotice = await this.ews.checkPlayerRankdownNotice(player.id);

        if (player.league === League.FOUNDATION || !playerHasNotice) {
            await command.reply(await this.embedService.getGenericEmbed("You are not eligible for a rank down", "You may only rank down if you have received a notification from me that you are eligible"));
            return;
        }
        const collector = new MultiMessageCollectorHelper(command);
        const confirmationText = `${player.name} has accepted a rank down`;
        collector.add(async (message: Message) => {
            if (message.content === confirmationText) {
                await this.eloService.processRankOut(player.id, this.leagueService.getLeagueDown(player.league), false);
                await this.ews.clearPlayerRankdownNotice(player.id);
                return [CollectorHelperExitStatus.SUCCESS];
            } else {
                return [CollectorHelperExitStatus.FAIL, `Please respond \`${confirmationText}\` to accept.`];
            }
        });
        await command.reply(await this.embedService.getGenericEmbed("You are eligible for a rank down",
            `Once you rank down, you may be ineligible for playoff series.

${Unicode.WARNING} ***You will be ranked down immediately, and will be unable to play in games in your current league for this week*** ${Unicode.WARNING}

If you would like to continue with your rank down, please respond:
\`\`\`${confirmationText}\`\`\``));
        collector.start();


    }
}
