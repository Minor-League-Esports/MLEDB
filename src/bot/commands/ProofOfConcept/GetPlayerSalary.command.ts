import {MikroORM, NotFoundError} from "@mikro-orm/core";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {Player} from "../../../models/db/Player/Player.type";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {MLECommand} from "../../helpers/MLECommand";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { RateLimitGuard } from "../../guards/RateLimitGuard";


export class GetPlayerSalary {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    orm: MikroORM;

    @Command("test")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Test if the bot is online"
    })
    async TestCommand(command: CommandMessage): Promise<void> {
        await command.react("👍");
    }

    // TODO: At some point, write a notnull argument guard

    @Command("playerSalary :mleid")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("playerSalary", 10),
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Get the salary of a player in MLE",
        args: {
            mleid: "The MLEID of the player to check"
        }
    })
    @MLECommand()
    async getSalary(command: CommandMessage): Promise<void> {
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!salary [mleid]`");
            return;
        }
        const mleid = command.args["mleid"];
        try {
            let player: Player;
            if (mleid === "me") {
                player = await this.playerService.getPlayerByDiscordId(command.author.id);
            } else {
                player = await this.playerService.getPlayerByMLEID(mleid, true);
            }
            await command.reply(`The player ${player.name} has a current salary is ${player.salary}!`);
        } catch (_e) {
            const e: Error = _e;
            if (e instanceof NotFoundError) {
                await command.reply("Invalid MLEID given, did you type it correctly?");
                return;
            }
            throw e;
        }
    }
}