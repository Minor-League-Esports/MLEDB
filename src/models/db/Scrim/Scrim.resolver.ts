import { Arg, Query, Resolver } from "type-graphql";
import { Scrim } from "./Scrim.type";
import { ScrimQuery } from "./Scrim.inputs";
import { TYPES } from "../../../services/types";
import { lazyInject } from "../../../services/inversify.config";
import { IScrimService } from "../../../services/Scrim/ScrimService";

@Resolver(() => Scrim)
export class ScrimResolver {
    @lazyInject(TYPES.ScrimService) scrimService: IScrimService;
    // Return all instances of Scrim
    @Query(() => [Scrim])
    async allScrims(): Promise<Array<Scrim>> {
        return await this.scrimService.getAllScrim(false);
    }

    @Query(() => Scrim)
    async scrim(@Arg("id") id: number): Promise<Scrim> {
        return await this.scrimService.getScrimById(id, false);
    }

    @Query(() => [Scrim])
    async scrims(@Arg("q") q: ScrimQuery): Promise<Array<Scrim>> {
        return await this.scrimService.getScrim(q, false);
    }
}
