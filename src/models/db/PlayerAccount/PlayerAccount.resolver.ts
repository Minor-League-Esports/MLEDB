import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { PlayerAccount } from "./PlayerAccount.type";
import { PlayerAccountInput, PlayerAccountQuery } from "./PlayerAccount.inputs";
import { IPlayerAccountService } from "../../../services/Player/PlayerAccountService";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";

@Resolver(() => PlayerAccount)
export class PlayerAccountResolver {
    @lazyInject(TYPES.PlayerAccountService)
    playerAccountService: IPlayerAccountService;

    // Return all instances of PlayerAccount
    @Query(() => [PlayerAccount])
    async allPlayerAccounts(): Promise<Array<PlayerAccount>> {
        return this.playerAccountService.getAllPlayerAccounts(true);
    }

    @Query(() => PlayerAccount)
    async playerAccount(@Arg("id") id: number): Promise<PlayerAccount> {
        return this.playerAccountService.getPlayerAccountById(id, true);
    }

    @Query(() => [PlayerAccount])
    async playerAccounts(@Arg("q") q: PlayerAccountQuery): Promise<Array<PlayerAccount>> {
        return this.playerAccountService.getPlayerAccounts(q, true);
    }

    @Mutation(() => PlayerAccount)
    async createPlayerAccount(@Arg("data") data: PlayerAccountInput): Promise<PlayerAccount> {
        return this.playerAccountService.createPlayerAccount(data);
    }

    @Mutation(() => PlayerAccount)
    async updatePlayerAccount(@Arg("data") data: PlayerAccountInput, @Arg("id") id: number): Promise<PlayerAccount> {
        return this.playerAccountService.updatePlayerAccount(data, id);
    }
}
