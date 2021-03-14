import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {ITeamService} from "../../../services/Team/TeamService";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {Team} from "../../../models/db/Team/Team.type";
import {Player} from "../../../models/db/Player/Player.type";

export abstract class WhoAmICommand {
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;

    @Command("teaminfo :team_name")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("teaminfo", 10),
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Gets some roster info about the specified team",
        documentation: {
            verboseDescription: "Tells you who they players and staff are on a franchise.",
            args: {
                team_name: "The name of the team (case sensitive) that you would like to look up"
            }
        }
    })
    @MLECommand()
    async whoami(command: CommandMessage): Promise<void> {
        if(!command.args["team_name"]) {
            await command.reply(await this.des.getGenericEmbed("Please provide a team name!", ""));
            return;
        }
        let team: Team;
        try {
            const team_name = await this.brandingService.toProperCase(command.args.team_name);
            team = await this.teamService.getTeamByName(team_name);
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const roster = (await team.players.init()).getItems().reduce<Record<string,Array<string>>>((r, p) => {
            if(!r.hasOwnProperty(p.league)) {
                r[p.league] = [];
            }
            r[p.league].push(`**${p.name}** (${p.salary})`);
            return r;
        }, {});
        const embed = await this.des.getTeamEmbed(team.name, {title: `${team.name} Roster`});
        Object.entries(roster).forEach(([league, players]) => {
            embed.addField(league, players.join("\n"));
        });

        await command.reply(embed);




    }
}