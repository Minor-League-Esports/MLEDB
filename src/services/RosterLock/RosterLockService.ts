import {inject, injectable} from "inversify";


export interface IRosterLockService {
    isRosterLocked(): Promise<boolean>;

}

@injectable()
export class RosterLockService implements IRosterLockService {

    async isRosterLocked(): Promise<boolean> {
        /*What are the conditions for Roster to be locked.
        Playoffs or Offseason (Outside Dates range in the season)
        Soviet "We are not in a Roster Lock if we are in a season and the season we are in does not have a Roster lock
        If (Season Date Range Includes now && Season.RosterLock == False)
        Determine how to query using query builder to compare today's date (which is information that we have) against season date ranges.
        */

        //Query Builder
        return true;
    }

}