import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {Player} from "../../../models/db/Player/Player.type";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {injectable} from "inversify";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MessageEmbed} from "discord.js";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {IEligibilityDataService} from "../../../services/Eligibility/EligibilityDataService";

@injectable()
export abstract class PlayerInfoCommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.AuthenticationService) authenticationService: IAuthenticationService;
    @lazyInject(TYPES.DiscordHelperService) discordHelperService: IDiscordHelperService;
    @lazyInject(TYPES.EligibilityDataService) eds: IEligibilityDataService;


    @Command("salary")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("salary", 10)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Shows your salary card and basic information",
        documentation: {
            verboseDescription: "Shows your salary information including MLE Name, League, Team, Salary, Peak MMR, MLEID, and Team Role"
        }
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

    @Command("getSalary :identification")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Shows a player's salary card and information",
        documentation: {
            verboseDescription: "Shows a player's salary information including their MLE Name, League, Team, Salary, Peak MMR, and Team Role",
            args: {
                identification: "The player to see information for; can either be their MLEID, or an @ mention"
            }
        }
    })
    @MLECommand()
    async LOSalary(command: CommandMessage): Promise<void> {
        try {
            let player: Player;
            if (await this.authenticationService.getPermissionLevelByDiscordId(command.author.id) > AuthenticationTier.LO) {
                player = await this.playerService.getPlayerByDiscordId(command.author.id);
            } else {
                player = await this.discordHelperService.resolvePlayerId(command.args["identification"].toString());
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
            .setDescription(`This player does not appear to be a Free Agent in MLE. 
            Please apply for Free Agency using the app in <#435916842343727106>.`)
            .setFooter(`${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US", {timeZone: "America/New_York"})}`);
        await command.reply(notInDBEmbed);
        console.log(e);
    }

    private async buildPlayerSalaryEmbed(player: Player) {
        const d = new Date();
        const playerLeague = player.league;
        const salaryEmbed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(playerLeague))
            .setThumbnail(await this.brandingService.getLeagueBadge(playerLeague))
            .setTitle(`${player.name}'s Salary Card`)
            .addField("MLEID", player.mleid,true)
            .addField("League", await this.brandingService.toProperCase(playerLeague), true)
            .addField("Team", await this.brandingService.teamSyntax(player.team.name), true)
            .addField("Salary", player.salary.toFixed(1), true)
            .addField("Peak MMR", player.peakMMR, true)
            .addField("Role", await this.brandingService.roleSyntax(player.role), true)
            //.addField('\u200B','\u200B') TODO: Include if the below is implemented (blank line)
            //TODO: See if Player MMR is required and if so include here
            //TODO: Add Scrim points and Eligibility Information when done with issues.
            .setFooter(`${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US", {timeZone: "America/New_York"})}`);
        return salaryEmbed;
    }

    @Command("e")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Get your eligibility information",
        documentation: {
            verboseDescription: "Fill this out",
            args: {
                identification: "Fill this out too"
            }
        }
    })
    @MLECommand()
    async eligibility(command: CommandMessage): Promise<void> {
        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        const eligibility = await this.eds.getEligibilityDatas({
            player: player.id
        });

        let sp = 0;
        for (const e of eligibility) {
            sp += e.scrimPoints;
        }
        command.reply(`You have ${sp} Scrim Points.`);
    }
}