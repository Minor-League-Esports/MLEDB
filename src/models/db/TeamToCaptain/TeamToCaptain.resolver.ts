import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {TeamToCaptain} from "./TeamToCaptain.type";
import {TeamToCaptainInput, TeamToCaptainQuery} from "./TeamToCaptain.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {ITeamToCaptainService} from "../../../services/TeamToCaptain/TeamToCaptainService";
import {GraphQLError} from "graphql";
import {FilterQuery} from "@mikro-orm/core";


@Resolver(() => TeamToCaptain)
export class TeamToCaptainResolver {
    @lazyInject(TYPES.TeamToCaptainService) teamToCaptainService: ITeamToCaptainService ;

    // Return all instances of TeamToCaptain
    @Query(() => [TeamToCaptain])
    async allTeamToCaptains(): Promise<Array<TeamToCaptain>> {
        return this.teamToCaptainService.getAllTeamToCaptains(true);
    }
    // Find a single TeamToCaptain
    @Query(() => TeamToCaptain)
    async teamToCaptain(@Arg("id") id: number): Promise<TeamToCaptain> {
        const ttc = await this.teamToCaptainService.getTeamToCaptainById(id,true);
        if(ttc)
            return ttc;
        else
            throw new GraphQLError("Object does not exist");
    }

    @Query(() => [TeamToCaptain])
    async teamToCaptains(@Arg("q") q: TeamToCaptainQuery): Promise<Array<TeamToCaptain>> {
        return this.teamToCaptainService.getTeamToCaptains(q as FilterQuery<TeamToCaptain>, true);

    }

    @Mutation(() => TeamToCaptain)
    async createTeamToCaptain(@Arg("data") data: TeamToCaptainInput): Promise<TeamToCaptain> {
        return this.teamToCaptainService.createTeamToCaptain(data);
    }

    @Mutation(() => TeamToCaptain)
    async updateTeamToCaptain(@Arg("data") data: TeamToCaptainInput, @Arg("id") id: number): Promise<TeamToCaptain> {
        return this.teamToCaptainService.updateTeamToCaptain(data, id);
    }
}