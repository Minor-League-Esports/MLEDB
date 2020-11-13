import {Container} from "inversify";
import {TYPES} from "./types";
import {ILeagueService, LeagueService} from "./League/LeagueService";
import {IPlayerService, PlayerService} from "./Player/PlayerService";
import {IPlayerAccountService, PlayerAccountService} from "./Player/PlayerAccountService";
import {ITeamService, TeamService} from "./Team/TeamService";
import getDecorators from "inversify-inject-decorators";
import {MikroORM} from "@mikro-orm/core";
import {getORM} from "../ORMFactory";
import {Redis} from "ioredis";
import {getRedis} from "../IORedisFactory";

let initialized = false;
export let myContainer = new Container();
export let lazyInject = getDecorators(myContainer, true).lazyInject;
export const initInversify = async () => {
    if (initialized) return;

    // Service bindings
    myContainer.bind<IPlayerService>(TYPES.PlayerService).to(PlayerService);
    myContainer.bind<IPlayerAccountService>(TYPES.PlayerAccountService).to(PlayerAccountService);
    myContainer.bind<ITeamService>(TYPES.TeamService).to(TeamService);
    myContainer.bind<ILeagueService>(TYPES.LeagueService).to(LeagueService);

    // Singleton bindings

    myContainer.bind<MikroORM>(TYPES.ORM).toConstantValue(await getORM());
    myContainer.bind<Redis>(TYPES.Redis).toConstantValue(await getRedis());


    lazyInject = getDecorators(myContainer, true).lazyInject;
    initialized = true;
    console.log("Done.")
}