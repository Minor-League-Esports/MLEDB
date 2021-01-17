import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {MikroORM} from "@mikro-orm/core";
import {ISeasonService} from "../Season/SeasonService";



export interface IRosterLockService {
    isRosterLocked(): Promise<boolean>;
    //toggleRosterLock(seasonNumber: Number): Promise<boolean>;

}

@injectable()
export class RosterLockService implements IRosterLockService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;


    async isRosterLocked(): Promise<boolean> {
        const seasonOrNull = await this.seasonService.getCurrentSeason();
        if (seasonOrNull && seasonOrNull.rosterLocked) {
            return true
        }
        ;
        return false;
    }
}