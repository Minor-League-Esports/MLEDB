import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {injectable} from "inversify";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import { IFranchiseStaffService } from "../../../services/FranchiseStaff/FranchiseStaffService";
import { ITeamService } from "../../../services/Team/TeamService";

@injectable()
export abstract class WhoAmICommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.FranchiseStaffService) franchiseStaffService: IFranchiseStaffService;

    @Command("whoami")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("whoami", 10),
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Returns your MLEID",
        documentation: {
            verboseDescription: "Returns your MLEID, useful for running other commands that require MLEIDs"
        }
    })
    @MLECommand()
    async whoami(command: CommandMessage): Promise<void> {
        try {
            const player = await this.playerService.getPlayerByDiscordId(command.author.id);
            await command.reply(`You are ${player.name} and your MLEID is ${player.mleid}. Your authentication level is ${await this.authService.getPermissionLevelByDiscordId(command.author.id)}`);
        } catch (e) {
            await command.reply("You do not appear to be in MLE!");
            console.log(e);
        }
    }

    @Command("test")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "For testing"
    })
    @MLECommand()
    async test(command: CommandMessage): Promise<void> {
        const pandas = await this.teamService.getTeamByName("Pandas");
        const staff = await this.franchiseStaffService.getAllFranchiseStaff(pandas);
        console.log(staff);

        const message = staff.map(p => p.id).join(", ");
        await command.reply(`Staff: ${message}`);
    }
}