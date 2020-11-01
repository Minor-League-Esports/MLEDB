import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {PlayerAccount} from "./PlayerAccount.type";
import {PlayerAccountInput, PlayerAccountQuery} from "./PlayerAccount.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => PlayerAccount)
export class PlayerAccountResolver {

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
        const playerAccount = new PlayerAccount(data);
        playerAccount.id = 0;
        console.log(playerAccount);
        await (await getORM()).em.persistAndFlush([playerAccount]);
        return playerAccount;
    }

    @Mutation(() => PlayerAccount)
    async updatePlayerAccount(@Arg("data") data: PlayerAccountInput, @Arg("id") id: number){
        let playerAccount = await (await getORM()).em.findOneOrFail(PlayerAccount, {id});
        playerAccount = Object.assign(playerAccount, data);
        await (await getORM()).em.persistAndFlush([playerAccount]);
        return playerAccount;
    }
}