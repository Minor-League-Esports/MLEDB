import {MikroORM} from "@mikro-orm/core";
// import {EntityManager} from "@mikro-orm/postgresql";
import {inject, injectable} from "inversify";
import {ScrimType} from "../../models/db/Enums/ScrimType";
import {Scrim} from "../../models/db/Scrim/Scrim.type";
import {TYPES} from "../types";

export type BatchScrimPoints = Map<number, number>

export interface IEligibilityService {
    getScrimPointsBaseValue(scrim: Scrim): Promise<number>;
}

@injectable()
export class EligibilityService {
    @inject(TYPES.ORM) orm: MikroORM;
    
    async getScrimPointsBaseValue(scrim: Scrim): Promise<number> {
        switch (scrim.type) {
            case ScrimType.ROUND_ROBIN:
                return 6;

            case ScrimType.BEST_OF:
            default:
                return 5;
        }
    }

    // async getScrims(playerId: number): Promise<void> {
    //     const qb = (this.orm.em as EntityManager).createQueryBuilder(Scrim);
    //     const thing = await qb.select("*", true)
    //         .where({series: {}})
    //         .getResultList();
    // }
}
