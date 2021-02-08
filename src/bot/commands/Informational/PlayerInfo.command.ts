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

@injectable()
export abstract class PlayerInfoCommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.AuthenticationService) authenticationService: IAuthenticationService;

    @Command("salary :identification")
    @Guard(
        RequestContextGuard
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Shows a player's salary card and information",
        documentation: {
            verboseDescription: "Shows a player's salary information including their MLE Name, League, Team, Salary, Peak MMR, and Team Role",
            args: {
                identification: "The player to see information for; can either be their MLEID, or an @ mention"
            }
        }
    })
    @MLECommand()
    async salary(command: CommandMessage): Promise<void> {
        try {
            let player: Player;
            if(await this.authenticationService.getPermissionLevelByDiscordId(command.author.id) > AuthenticationTier.LO){
                player = await this.playerService.getPlayerByDiscordId(command.author.id);
            }
            else {

                const id = command.args["identification"]?.toString();

                const dIDRegex = id?.match(/^<@!([\d]+)>$/);

                if (dIDRegex) {
                    player = await this.playerService.getPlayerByDiscordId(dIDRegex[1]);
                } else {
                    const mleIDRegex = id?.match(/^([\d]+)$/);
                    if (mleIDRegex) {
                        player = await this.playerService.getPlayerByMLEID(mleIDRegex[1]);
                    } else {
                        player = await this.playerService.getPlayerByDiscordId(command.author.id);
                    }
                }
            }

            const d = new Date();
            const playerLeague = player.league;
            const salaryEmbed = new MessageEmbed()
                .setColor(await this.brandingService.getColorByLeague(playerLeague))
                .setThumbnail(await this.brandingService.getLeagueBadge(playerLeague))
                .setTitle(`${player.name}'s Salary Card`)
                .addField("MLE Name", player.name, true)
                .addField("League", await this.brandingService.toProperCase(playerLeague), true)
                .addField("Team", await this.brandingService.toProperCase(player.team.name),true)
                .addField("Salary",player.salary,true)
                .addField("Peak MMR",player.peakMMR,true)
                .addField("Role",await this.brandingService.roleSyntax(player.role),true)
                //.addField('\u200B','\u200B') TODO: Include if the below is implemented (blank line)
                //TODO: See if Player MMR is required and if so include here
                //TODO: Add Scrim points and Eligibility Information when done with issues.
                .setFooter(`${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US",{timeZone:"America/New_York"})}`);
            await command.reply(salaryEmbed);
        } catch (e) {
            const d = new Date();
            const notInDBEmbed = new MessageEmbed()
                .setColor(await this.brandingService.getMLEColors())
                .setThumbnail(await this.brandingService.getMLELogoLink())
                .setTitle("This player is not an active MLE Free Agent!")
                .setDescription(`This player does not appear to be a Free Agent in MLE. 
            Please apply for Free Agency using the app in <#435916842343727106>.`)
                .setFooter(`${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US",{timeZone:"America/New_York"})}` );
            await command.reply(notInDBEmbed);
            console.log(e);
        }
    }
}