import {Arg, FieldResolver, Mutation, PubSub, PubSubEngine, Query, Resolver, Root, Subscription} from "type-graphql";
import {Player, PlayerCore} from "./Player.type";
import {PlayerInput, PlayerQuery} from "./Player.inputs";
import {Platform} from "../Enums/Platform";
import {getORM} from "../../../ORMFactory";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {OrgTeam} from "../Enums/OrgTeam";
import {AuthenticationTier} from "../Enums/AuthenticationTier";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {Team} from "../Team/Team.type";
import {League} from "../Enums/League";

@Resolver(of => PlayerCore)
export class PlayerCoreResolver {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @FieldResolver()
    elo() {
        return Math.random() * 100;
    }


    @FieldResolver()
    preferredPlatform(@Root() player: PlayerCore | Player): Promise<Platform> {
        return this.playerService.getPreferredPlatform(player);
    }

}

@Resolver(of => Player)
export class PlayerResolver extends PlayerCoreResolver {
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;

    @FieldResolver()
    async accounts(@Root() player: Player, @Arg("platform", {nullable: true}) platform: Platform) {
        return this.playerService.getPlayerAccountsByPlatform(player,platform);
    }

    @FieldResolver()
    orgTeams(@Root() player: Player): Promise<Array<OrgTeam>> {
        return this.playerService.getOrgTeams(player);
    }

    // Return all instances of Player
    @Query(() => [Player])
    async allPlayers() {
        const output = await (await getORM()).em.find(Player, {}, {populate: true});
        return output;
    }

    @Query(() => Player)
    async player(@Arg("id") id: number) {
        return this.playerService.getPlayerById(id, true);
    }

    @Query(() => [Player])
    async players(@Arg("q") q: PlayerQuery) {
        return this.playerService.getPlayers(q, true);
    }

    @Query(() => AuthenticationTier)
    async authTier(@Arg("discordId") did: string) {
        return this.authService.getPermissionLevelByDiscordId(did);
    }

    @Mutation(() => Player)
    async createPlayer(@Arg("data") data: PlayerInput) {
        return this.playerService.createPlayer(data);
    }

    @Mutation(() => Player)
    async updatePlayer(@Arg("data") data: PlayerInput, @Arg("id") id: number, @PubSub() pubSub: PubSubEngine) {
        const player = await this.playerService.updatePlayer(data, id, pubSub);
        if (data.salary && player.salary !== data.salary && pubSub) {
            await pubSub.publish("SALARY", player);
        }

        return player;
    }

    @Subscription(() => Player, {topics: "SALARY"})
    salaryChanges(@Root() player: Player, @Arg("id") id: number) {
        return this.playerService.getPlayerById(id);
    }
}
