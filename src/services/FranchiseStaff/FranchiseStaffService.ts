
import {inject, injectable} from "inversify";
import {Fixture} from "../../models/db/Fixture/Fixture.type";
import {FixtureInput, FixtureQuery} from "../../models/db/Fixture/Fixture.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";
import { Player } from "../../models/db/Player/Player.type";
import { FranchiseStaff } from "../../models/db/Enums/FranchiseStaff";
import { Team } from "../../models/db/Team/Team.type";
import { ITeamToCaptainService } from "../TeamToCaptain/TeamToCaptainService";
import { TeamToCaptainQuery } from "../../models/db/TeamToCaptain/TeamToCaptain.inputs";
import { TeamToCaptain } from "../../models/db/TeamToCaptain/TeamToCaptain.type";
import { League } from "../../models/db/Enums/League";


export interface IFranchiseStaffService {
    getAllFranchiseStaff(team: Team): Promise<Array<Player>>;

    getAssitantGeneralManagers(team: Team): Promise<Array<Player>>;

    getCaptains(team: Team): Promise<Array<Player>>;

    getFranchiseStaffMap(team: Team): Promise<Map<Player, FranchiseStaff>>;

    // getPositionsByPlayer(player: Player): Promise<Map<Player, FranchiseStaff>>;

    // removePlayerFromFranchiseStaff(player: Player, team: Team): Promise<void>;
}

@injectable()
export class FranchiseStaffService implements IFranchiseStaffService {
    @inject(TYPES.TeamToCaptainService) teamToCaptainService: ITeamToCaptainService;

    async getAllFranchiseStaff(team: Team): Promise<Array<Player>> {
        const staff = [];
        if (team.franchiseManager) staff.push(team.franchiseManager);
        if (team.generalManager) staff.push(team.generalManager);
        staff.push(...(await this.getAssitantGeneralManagers(team)));
        staff.push(...(await this.getCaptains(team)));
        if (team.prSupport) staff.push(team.prSupport);

        return staff;
    }

    async getAssitantGeneralManagers(team: Team): Promise<Array<Player>> {
        const agms = [];
        if (team.doublesAssistantGeneralManager) agms.push(team.doublesAssistantGeneralManager);
        if (team.standardAssistantGeneralManager) agms.push(team.standardAssistantGeneralManager);
        return agms;
    }

    async getCaptains(team: Team): Promise<Array<Player>> {
        const captains = [];
        if (team.captains) {
            const foundationTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.FOUNDATION);
            const academyTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.ACADEMY);
            const championTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.CHAMPION);
            const masterTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.MASTER);
            const premierTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.PREMIER);

            if (foundationTeamToCaptain?.player) captains.push(foundationTeamToCaptain.player);
            if (academyTeamToCaptain?.player) captains.push(academyTeamToCaptain.player);
            if (championTeamToCaptain?.player) captains.push(championTeamToCaptain.player);
            if (masterTeamToCaptain?.player) captains.push(masterTeamToCaptain.player);
            if (premierTeamToCaptain?.player) captains.push(premierTeamToCaptain.player);
        }
        return captains;
    }

    getFranchiseStaffMap(team: Team): Promise<Map<Player, FranchiseStaff>> {
        
    }

    // removePlayerFromFranchiseStaff(player: Player, team: Team): Promise<void>;

}