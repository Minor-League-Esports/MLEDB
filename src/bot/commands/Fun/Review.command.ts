import {lazyInject} from "../../../services/inversify.config";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {TYPES} from "../../../services/types";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {OrgTeam} from "../../../models/db/Enums/OrgTeam";


export abstract class ReviewCommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;


    @Command("review")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Find a developer to review your code",
    })
    async review(command: CommandMessage): Promise<void> {
        const allDevs = await this.playerService.getPlayersByOrgTeam(OrgTeam.MLEDB_ADMIN);
        const randomDev = allDevs[Math.floor(Math.random() * allDevs.length)];
        command.reply(`The lucky winner is <@${randomDev.discordId}>`);
    }
}