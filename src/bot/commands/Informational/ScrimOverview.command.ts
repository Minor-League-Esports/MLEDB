import {injectable} from "inversify";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {Player} from "../../../models/db/Player/Player.type";
import {MikroORM} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {Scrim} from "../../../models/db/Scrim/Scrim.type";

@injectable()
export abstract class ScrimOverviewCommand {
    @lazyInject(TYPES.DiscordEmbedService) discordEmbedService: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) discordHelperService: IDiscordHelperService;
    @lazyInject(TYPES.ORM) orm: MikroORM;


@Command("ScrimOverview :playerIdentifier")
@Guard(
    RequestContextGuard,
    AuthenticationGuard(AuthenticationTier.CAPTAIN),
    RateLimitGuard("GetScrimOverview", 10)
)
@Infos({
    authTier: AuthenticationTier.CAPTAIN,
    description: "Shows a player's scrim results from the past 14 days",
    documentation: {
        verboseDescription: "Shows your salary information including MLE Name, League, Team, Salary, Peak MMR, MLEID, and Team Role"
    }
})
@MLECommand()
    async getScrimOverview(command: CommandMessage): Promise<void> {
        const embed  = await this.discordEmbedService.getGenericEmbed();
        if (!command.args){
            embed.setTitle("Invalid Use").setDescription("Please provide a player by MLEID or mention.");
            await command.reply(embed);
            return;
        }
        let player: Player;
        try{
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            player = await this.discordHelperService.resolvePlayerId(command.args["playerIdentifier"]);
        }catch (e) {
            embed.setTitle("Invalid Player Identifier").setDescription("Please provide a valid player by MLEID or mention");
            await command.reply(embed);
            return;
        }
        const em = this.orm.em as EntityManager;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const qb = em.createQueryBuilder(Scrim);
    }
}