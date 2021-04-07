import {Command, Guard, Infos, CommandMessage} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {League} from "../../../models/db/Enums/League";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {lazyInject} from "../../../services/inversify.config";
import {ILeagueService} from "../../../services/League/LeagueService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class WaiversCommands {
    @lazyInject(TYPES.BrandingService) bs: IBrandingService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.LeagueService) ls: ILeagueService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;

    @Command("getWaivers :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Get a list of all players currently on Waivers, by League.",
        documentation: {
            verboseDescription: "Get a list of all players currently on Waivers, by League."
        }
    })
    @MLECommand()
    async getWaivers(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }

        if (!command.args["league"]) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "You must provide a league argument."
                )
            );
            return;
        }

        const league = this.ls.resolveLeague(command.args["league"]);
        if (league === League.UNKNOWN) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    `I couldn't resolve ${command.args["league"]} into a league.`
                )
            );
            return;
        }

        const players = await this.ps.getPlayers({league: league, team: {name: "Waivers"}}, ["team"]);
        players.sort((a,b)=>a.salary-b.salary || a.name<b.name ? -1 : 1);

        await this.dhs.safeDm(
            command.author,
            await this.des.getGenericEmbed(
                `Here is a list of all players on Waivers in ${await this.bs.toProperCase(league)} League.`,
                `${players.map(p => `\`(${p.salary.toFixed(1).padStart(4, "0")}) ${p.name}\``).join("\n")}`,
                league
            )
        );
    }
}