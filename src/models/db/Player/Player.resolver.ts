import {Arg, FieldResolver, Mutation, PubSub, PubSubEngine, Query, Resolver, Root, Subscription} from "type-graphql";
import {Player, PlayerCore} from "./Player.type";
import {PlayerInput, PlayerQuery} from "./Player.inputs";
import {Platform} from "../Enums/Platform";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {OrgTeam} from "../Enums/OrgTeam";
import {AuthenticationTier} from "../Enums/AuthenticationTier";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {PlayerAccount} from "../PlayerAccount/PlayerAccount.type";

@Resolver(() => PlayerCore)
export class PlayerCoreResolver {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @FieldResolver()
    elo(): number {
        return Math.random() * 100;
    }


    @FieldResolver()
    preferredPlatform(@Root() player: PlayerCore | Player): Promise<Platform> {
        return this.playerService.getPreferredPlatform(player);
    }

}

@Resolver(() => Player)
export class PlayerResolver extends PlayerCoreResolver {
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;

    @FieldResolver()
    async accounts(@Root() player: Player, @Arg("platform", {nullable: true}) platform: Platform): Promise<Array<PlayerAccount>> {
        return this.playerService.getPlayerAccountsByPlatform(player,platform);
    }

    @FieldResolver()
    orgTeams(@Root() player: Player): Promise<Array<OrgTeam>> {
        return this.playerService.getOrgTeams(player);
    }

    // Return all instances of Player
    @Query(() => [Player])
    async allPlayers(): Promise<Array<Player>> {
        return this.playerService.getAllPlayers();
    }

    @Query(() => Player)
    async player(@Arg("id") id: number): Promise<Player> {
        return this.playerService.getPlayerById(id, true);
    }

    @Query(() => [Player])
    async players(@Arg("q") q: PlayerQuery): Promise<Array<Player>> {
        return this.playerService.getPlayers(q, true);
    }

    @Query(() => AuthenticationTier)
    async authTier(@Arg("discordId") did: string): Promise<AuthenticationTier> {
        return this.authService.getPermissionLevelByDiscordId(did);
    }

    @Mutation(() => Player)
    async createPlayer(@Arg("data") data: PlayerInput): Promise<Player> {
        return this.playerService.createPlayer(data);
    }

    @Mutation(() => Player)
    async updatePlayer(@Arg("data") data: PlayerInput, @Arg("id") id: number, @PubSub() pubSub: PubSubEngine): Promise<Player> {
        const player = await this.playerService.updatePlayer(data, id, pubSub);
        if (data.salary && player.salary !== data.salary && pubSub) {
            await pubSub.publish("SALARY", player);
        }

        return player;
    }

    @Subscription(() => Player, {topics: "SALARY"})
    salaryChanges(@Root() player: Player, @Arg("id") id: number): Promise<Player> {
        return this.playerService.getPlayerById(id);
    }
}
