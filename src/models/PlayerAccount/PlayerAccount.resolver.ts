import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {PlayerAccount} from "./PlayerAccount.type";
import {PlayerAccountInput, PlayerAccountQuery} from "./PlayerAccount.inputs";
import {orm} from "../../index";



@Resolver(of => PlayerAccount)
export class PlayerAccountResolver {

    // Return all instances of PlayerAccount
    @Query(() => [PlayerAccount])
    async allPlayerAccounts() {
        return await orm.em.find(PlayerAccount, {}, {populate:true});
    }

    @Query(() => PlayerAccount)
    async playerAccount(@Arg("id") id: number){
        return await orm.em.findOneOrFail(PlayerAccount, {id}, {populate:true});
    }

    @Query(()=> [PlayerAccount])
    async PlayerAccounts(@Arg("q") q: PlayerAccountQuery){
        return await orm.em.find(PlayerAccount, Object.assign(q), {populate: true})
    }

    @Mutation(() => PlayerAccount)
    async createPlayerAccount(@Arg("data") data: PlayerAccountInput) {
        const playerAccount = new PlayerAccount(data);
        playerAccount.id = 0;
        console.log(playerAccount);
        await orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }

    @Mutation(() => PlayerAccount)
    async updatePlayerAccount(@Arg("data") data: PlayerAccountInput, @Arg("id") id: number){
        let playerAccount = await orm.em.findOneOrFail(PlayerAccount, {id});
        playerAccount = Object.assign(playerAccount, data);
        await orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }
}