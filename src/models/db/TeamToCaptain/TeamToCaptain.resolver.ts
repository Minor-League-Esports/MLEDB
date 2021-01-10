import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {TeamToCaptain} from "./TeamToCaptain.type";
import {TeamToCaptainInput, TeamToCaptainQuery} from "./TeamToCaptain.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {ITeamToCaptainService} from "../../../services/TeamToCaptain/TeamToCaptainService";


@Resolver(of => TeamToCaptain)
export class TeamToCaptainResolver {
    @lazyInject(TYPES.TeamToCaptainService) teamToCaptainService: ITeamToCaptainService ;

    // Return all instances of TeamToCaptain
    @Query(() => [TeamToCaptain])
    async allTeamToCaptains() {
        return this.teamToCaptainService.getAllTeamToCaptains(true);
    }
    // Find a single TeamToCaptain
    @Query(() => TeamToCaptain)
    async teamToCaptain(@Arg("id") id: number) {
        return this.teamToCaptainService.getTeamToCaptainById(id,true);
    }

    @Query(() => [TeamToCaptain])
    async teamToCaptains(@Arg("q") q: TeamToCaptainQuery) {
        return this.teamToCaptainService.getTeamToCaptains(q, true)

    }

    @Mutation(() => TeamToCaptain)
    async createTeamToCaptain(@Arg("data") data: TeamToCaptainInput) {
        return this.teamToCaptainService.createTeamToCaptain(data);
    }

    @Mutation(() => TeamToCaptain)
    async updateTeamToCaptain(@Arg("data") data: TeamToCaptainInput, @Arg("id") id: number) {
        return this.teamToCaptainService.updateTeamToCaptain(data, id);
    }
}