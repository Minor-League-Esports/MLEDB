import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {PlayerAccount} from "./PlayerAccount.type";
import {PlayerAccountInput, PlayerAccountQuery} from "./PlayerAccount.inputs";
import {getORM} from "../../ORMFactory";
import {IPlayerAccountService} from "../../services/Player/PlayerAccountService";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";



@Resolver(of => PlayerAccount)
export class PlayerAccountResolver {

    @lazyInject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;

    // Return all instances of PlayerAccount
    @Query(() => [PlayerAccount])
    async allPlayerAccounts() {
        return await (await getORM()).em.find(PlayerAccount, {}, {populate:true});
    }

    @Query(() => PlayerAccount)
    async playerAccount(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(PlayerAccount, {id}, {populate:true});
    }

    @Query(()=> [PlayerAccount])
    async PlayerAccounts(@Arg("q") q: PlayerAccountQuery){
        return await (await getORM()).em.find(PlayerAccount, Object.assign(q), {populate: true})
    }

    @Mutation(() => PlayerAccount)
    async createPlayerAccount(@Arg("data") data: PlayerAccountInput) {
        return this.playerAccountService.createPlayerAccount(data);
    }

    @Mutation(() => PlayerAccount)
    async updatePlayerAccount(@Arg("data") data: PlayerAccountInput, @Arg("id") id: number){
        return this.playerAccountService.updatePlayerAccount(data, id);
    }
}