import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {Team} from "../../models/db/Team/Team.type";
import {Player} from "../../models/db/Player/Player.type";

/**
 * This service is responsible for updating a player's name, roles, etc.
 */
export interface ITransactionUpdateService {
    updatePlayerName(player: Player, newTeam: Team): Promise<Player>;

    updatePlayerRoles(player: Player, newTeam: Team, oldTeam: Team): Promise<Player>;
}

@injectable()
export class TransactionUpdateService implements ITransactionUpdateService {

}