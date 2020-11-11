import {IPlayerAccountService, PlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {NotFoundError} from "@mikro-orm/core";
import {PlayerAccount} from "../../../models/PlayerAccount/PlayerAccount.type";
import {Player} from "../../../models/Player/Player.type";
import {IPlayerService} from "../../../services/Player/PlayerService";

export abstract class PlayerAccountsCommand {
    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;


    @Command("accounts :mleid")
    @MLECommand()
    async getPlayerAccountHistory(command: CommandMessage) {
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!accounts [mleid]`");
            return;
        }
        const mleid = command.args["mleid"];
        try {
            let accounts: PlayerAccount[];
            let player: Player;
            if (mleid === "me") {
                accounts = await this.playerAccountService.getPlayerAccountsByDiscordId(command.author.id);
                player = await this.playerService.getPlayerByDiscordId(command.author.id);
            } else {
                accounts = await this.playerAccountService.getPlayerAccounts(mleid);
                player = await this.playerService.getPlayerByMLEID(mleid);
            }
            await command.reply(`${player.name}'s accounts: \n${accounts.map(a=>`${a.platform} | ${a.tracker}`).join("\n")}`);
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