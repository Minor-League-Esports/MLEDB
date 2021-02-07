import {inject, injectable} from "inversify";
import {Player} from "../../models/db/Player/Player.type";
import {IPlayerService} from "../Player/PlayerService";
import {TYPES} from "../types";


export interface IDiscordHelperService {
    resolvePlayerId(playerIdentifier: string): Promise<Player>
}

@injectable()
export class DiscordHelperService implements IDiscordHelperService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    async resolvePlayerId(playerIdentifier: string): Promise<Player>{
        if(playerIdentifier.length === 5) {
            // MLEID
            return this.playerService.getPlayerByMLEID(Number.parseInt(playerIdentifier), false);
        } else if (playerIdentifier.startsWith("<@")) {
            // DiscordID
            return this.playerService.getPlayerByDiscordId(
                playerIdentifier
                    .substring(2)
                    .substring(0,playerIdentifier.length-1)
            );
        } else {
            throw new Error("Invalid Player Identifier!");
        }
    }
}