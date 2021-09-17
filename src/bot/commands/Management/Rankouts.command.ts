import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {IEloDbService} from "../../../services/Elo/EloDbService";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {CollectorHelperExitStatus, MultiMessageCollectorHelper} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";
import {Unicode} from "../../../models/db/Enums/Unicode";
import {ILeagueService} from "../../../services/League/LeagueService";
import {IEloService} from "../../../services/Elo/EloService";
import {League} from "../../../models/db/Enums/League";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {IEloWorkerService} from "../../../services/Elo/EloWorkerService";
import {EloUpdateQueue} from "../../../jobs/EloUpdate/EloUpdate.Queue";
import {Jobs} from "../../../jobs/helpers";


export abstract class FranchiseCommand {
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


    @Command("runRankouts")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Run All Rankouts via ELO Manually",
        documentation: {
            verboseDescription: "Runs rankouts like they do on Monday at 12 Noon, but on demand",
        }
    })
    async runRankouts(command: CommandMessage):Promise<void>{
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message:await this.embedService.getGenericEmbed("Confirm that you would like to run **all rankouts** manually by reacting to this message")
            },
            onConfirm:{
                message: await this.embedService.getGenericEmbed("Running All Rankouts"),
                callback: async ()=> {
                    await EloUpdateQueue.queue.add(Jobs.ELO_UPDATE,true);
                }
            },
            onCancel: {message: await this.embedService.getGenericEmbed("Cancelling.")},
            onTimeOut: {message: await this.embedService.getGenericEmbed("Confirmation timed out.")},
            timeout: 1000 * 60 * 5,
        });

    }




    @Command("rankout :mention :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Rank a player into a specific league",
        documentation: {
            verboseDescription: "Manually rank a player into the specified league.",
        }
    })
    async rankout(command: CommandMessage): Promise<void> {
        const [player, newLeague] = await Promise.all([
            this.playerService.resolvePlayer(command.mentions.members?.first() ?? command.args["mention"]),
            this.leagueService.resolveLeague(command.args["league"])
        ]);
        if (!newLeague) {
            await command.channel.send(await this.embedService.getGenericEmbed("Cannot resolve your league mention."));
            return;
        }
        if (newLeague === League.UNKNOWN) {
            await command.channel.send(await this.embedService.getGenericEmbed(`This command does not work for ${newLeague}`));
            return;
        }
        if (!player) {
            await command.channel.send(await this.embedService.getGenericEmbed("Cannot resolve your player mention."));
            return;
        }

        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: await this.embedService.getGenericEmbed("Please confirm this rank out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`)
            },
            onConfirm: {
                message: await this.embedService.getGenericEmbed("I am now processing this rank out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`),
                callback: async () => {
                    const leagueDirection = await this.leagueService.discernLeagueDirection(player.league, newLeague);
                    const up = leagueDirection === 1 ? true : false;
                    await this.eloService.processRankOut(player.id, newLeague, up);
                    command.channel.send(await this.embedService.getGenericEmbed("Rank out processed.", `<@${player.discordId}> is now in ${newLeague}.`));
                }
            },
            onCancel: {
                message: await this.embedService.getGenericEmbed("You have cancelled this rank out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`)
            },
            onTimeOut: {
                message: await this.embedService.getGenericEmbed("Your confirmation of this rank out has timed out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`)
            }
        });
    }
}
