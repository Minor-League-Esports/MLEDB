import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { Player } from "../../../models/db/Player/Player.type";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { injectable } from "inversify";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { MessageEmbed } from "discord.js";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { IAuthenticationService } from "../../../services/Authentication/AuthenticationService";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RateLimitGuard } from "../../guards/RateLimitGuard";
import { IEligibilityService } from "../../../services/Eligibility/EligibilityService";
import { IScrimService } from "../../../services/Scrim/ScrimService";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { IWhiteHatService } from "../../../services/WhiteHat/WhiteHatService";
import { WhiteHatEmoji } from "../../../models/internal/Emojis";
import { ILogService } from "../../../services/Log/LogService";
import { Chrono } from "chrono-node";

@injectable()
export abstract class PlayerInfoCommand {
    @lazyInject(TYPES.Chrono) chrono: Chrono;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.AuthenticationService)
    authenticationService: IAuthenticationService;
    @lazyInject(TYPES.DiscordHelperService)
    discordHelperService: IDiscordHelperService;
    @lazyInject(TYPES.ScrimService) ss: IScrimService;
    @lazyInject(TYPES.EligibilityService) es: IEligibilityService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.WhiteHatService) whs: IWhiteHatService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    @Command("salary")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.PLAYER), RateLimitGuard("salary", 10))
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Shows your salary card and basic information",
        documentation: {
            verboseDescription:
                "Shows your salary information including MLE Name, MLEID, League, Team, Salary, Scrim Points, and Eligibility",
        },
    })
    @MLECommand()
    async salary(command: CommandMessage): Promise<void> {
        try {
            const player: Player = await this.playerService.getPlayerByDiscordId(command.author.id);

            const salaryEmbed = await this.buildPlayerSalaryEmbed(player);
            await command.reply(salaryEmbed);
        } catch (e) {
            await this.printErrorCard(command, e);
        }
    }

    @Command("getSalary :mention")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Shows a player's salary card and information",
        documentation: {
            verboseDescription:
                "Shows a player's salary information including MLE Name, MLEID, League, Team, Salary, Scrim Points, and Eligibility",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)",
            },
        },
    })
    @MLECommand()
    async LOSalary(command: CommandMessage): Promise<void> {
        try {
            const player = await this.playerService.resolvePlayer(
                command.mentions.users.first() ?? command.args["mention"]
            );
            if (!player) {
                await this.discordHelperService.safeDm(
                    command.author,
                    await this.des.getGenericEmbed("I couldn't figure out who you're trying to mention.")
                );
                return;
            }

            const salaryEmbed = await this.buildPlayerSalaryEmbed(player);
            await command.reply(salaryEmbed);
        } catch (e) {
            await this.printErrorCard(command, e);
        }
    }

    private async printErrorCard(command: CommandMessage, e: any) {
        const d = new Date();
        const notInDBEmbed = new MessageEmbed()
            .setColor(await this.brandingService.getMLEColors())
            .setThumbnail(await this.brandingService.getMLELogoLink())
            .setTitle("This player is not an active MLE Free Agent!")
            .setDescription(
                `This player does not appear to be a Free Agent in MLE. 
            Please apply for Free Agency using the app in <#435916842343727106>.`
            )
            .setFooter(
                `${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US", {
                    timeZone: "America/New_York",
                })}`
            );
        await command.reply(notInDBEmbed);
        await this.ls.log(e);
    }

    private async buildPlayerSalaryEmbed(player: Player) {
        const d = new Date();
        const playerLeague = player.league;
        const salaryEmbed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(playerLeague))
            .setThumbnail(await this.brandingService.getLeagueBadge(playerLeague))
            .setTitle(
                `${player.name}'s Salary Card ${(await this.whs.isWhiteHat(player)) ? WhiteHatEmoji.WHITEHAT : ""}`
            )
            .addField("MLEID", player.mleid, true)
            .addField("League", await this.brandingService.toProperCase(playerLeague), true)
            .addField("Team", await this.brandingService.teamSyntax(player.team.name), true)
            .addField("Salary", player.salary.toFixed(1), true)
            .addField("Scrim Points", await this.es.getScrimPoints(player), true)
            .addField("30 Points Until", await this.es.getLapseDate(player), true)
            //.addField('\u200B','\u200B') TODO: Include if the below is implemented (blank line)
            //TODO: See if Player MMR is required and if so include here
            //TODO: Add Scrim points and Eligibility Information when done with issues.
            .setFooter(
                `${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US", {
                    timeZone: "America/New_York",
                })}`
            );
        return salaryEmbed;
    }

    @Command("scrimpoints :date")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.PLAYER))
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Get your current Scrim Points total.",
        documentation: {
            verboseDescription:
                "Get your total number of Scrim Points earned, counting only the last 30 days of scrims as of `date`.",
            args: {
                date: 'The date at which to consider your scrim points total. Can be a natural language date (e.g. "next friday", or "two weeks ago"). Defaults to the time of the command being used.',
            },
        },
    })
    @MLECommand()
    async scrimPoints(command: CommandMessage): Promise<void> {
        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        const commaArgs = await this.discordHelperService.getCommaArgs(command);
        const rawDate = new Date();
        const dateArg = commaArgs.shift() ?? rawDate.toString();
        const date = this.chrono.parseDate(dateArg, rawDate) ?? rawDate;
        await command.reply(
            await this.des.getGenericEmbed(
                `You have ${await this.es.getScrimPoints(
                    player,
                    date
                )} Scrim Points as of ${date.toLocaleString()} UTC.`,
                undefined,
                player.league
            )
        );
    }
}
