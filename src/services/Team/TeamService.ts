import { EntityData, FilterQuery, MikroORM, Populate } from "@mikro-orm/core";
import { Team } from "../../models/db/Team/Team.type";
import { IPlayerService } from "../Player/PlayerService";
import { inject, injectable } from "inversify";
import { TYPES } from "../types";
import { Player } from "../../models/db/Player/Player.type";
import { League } from "../../models/db/Enums/League";
import { TeamInput } from "../../models/db/Team/Team.inputs";
import { Role as Slot } from "../../models/db/Enums/Role";
import { ISalaryCapService } from "../SalaryCap/SalaryCapService";
import { GuildChannel, Role } from "discord.js";
import { ISeasonService } from "../Season/SeasonService";
import { EntityManager } from "@mikro-orm/postgresql";
import { Fixture } from "../../models/db/Fixture/Fixture.type";

export type TeamResolvable = Team | string | number | GuildChannel | Slot;

export interface ITeamService {
    getTeamByMLEID(mleid: number): Promise<Team>;

    getTeamByPlayerDiscordId(discordId: string, populate?: Populate<Team>): Promise<Team>;

    getAverageSalaryForTeam(team: Team, league?: League): Promise<number>;

    getTotalSalaryForTeam(team: Team, league?: League): Promise<number>;

    getPlayers(team: Team, league?: League, includeNonPlaying?: boolean): Promise<Array<Player>>;

    getTeams(q: FilterQuery<Team>, populate?: Populate<Team>): Promise<Array<Team>>;

    getTeamByName(teamName: string, populate?: Populate<Team>): Promise<Team>;

    getAllTeams(populate?: Populate<Team>): Promise<Array<Team>>;

    getMetaTeams(): Promise<Array<Team>>;

    createTeam(data: TeamInput): Promise<Team>;

    updateTeam(data: EntityData<Team>, name: string): Promise<Team>;

    getCaptains(team: Team): Promise<Array<Player>>;

    getExtraSalaryCap(team: Team, league: League): Promise<number>;

    resolveTeam(data: TeamResolvable, populate?: Populate<Team>): Promise<Team | undefined>;

    flushTeam(team: Team): Promise<Team>;

    populateTeam(team: Team, populate: Populate<Team>): Promise<Team>;

    getTeamsByLeague(league: League, season?: number): Promise<Array<Team>>;

    hasFixturesInLeagueAndSeason(team: Team, league: League, season?: number): Promise<boolean>;
}

@injectable()
export class TeamService implements ITeamService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.SalaryCapService) salaryCapService: ISalaryCapService;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;

    async getTeamByMLEID(mleid: number): Promise<Team> {
        const player = await this.playerService.getPlayerByMLEID(mleid, ["team"]);
        return player.team;
    }

    async getTeamByPlayerDiscordId(discordId: string, populate = false): Promise<Team> {
        const player = await this.playerService.getPlayerByDiscordId(discordId, ["team"]);
        return this.getTeamByName(player.team.name, populate);
    }

    async getTeamByName(teamName: string, populate = false): Promise<Team> {
        switch (teamName.toUpperCase()) {
            case "FA":
            case "RFA":
            case "FP":
                break;
            default:
                teamName = teamName.charAt(0).toUpperCase() + teamName.slice(1).toLowerCase();
                break;
        }
        return this.orm.em.findOneOrFail(Team, { name: teamName }, { populate });
    }

    async getAverageSalaryForTeam(team: Team, league?: League): Promise<number> {
        await team.players.init();
        let output: number;
        if (league) {
            const leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase());
            if (leaguePlayers.length === 0) output = 0;
            else output = leaguePlayers.reduce((v, p) => v + p.salary, 0) / leaguePlayers.length;
        } else {
            output = team.players.getItems().reduce((v, p) => v + p.salary, 0) / team.players.count();
        }
        return Math.round(output * 100) / 100;
    }

    async getTotalSalaryForTeam(team: Team, league?: League): Promise<number> {
        if (league) {
            const leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase());
            if (leaguePlayers.length === 0) return 0;
            return leaguePlayers.reduce((v, p) => v + p.salary, 0);
        } else {
            return team.players.getItems().reduce((v, p) => v + p.salary, 0);
        }
    }

    async getPlayers(team: Team, league?: League, includeNonPlaying = false): Promise<Array<Player>> {
        const players = team.players.getItems().filter(p => p.role !== Slot.NONE || includeNonPlaying);
        if (league) {
            return players.filter(p => p.league.toLowerCase() === league.toLowerCase());
        } else {
            return players;
        }
    }

    async getCaptains(team: Team): Promise<Array<Player>> {
        if (!team.captains) return [];
        if (team.captains.isInitialized(true)) {
            //map the TeamToCaptain to its player, and filter out any undefined entries, then cast to Player[]
            return team.captains
                .getItems()
                .map(ttc => ttc.player)
                .filter(p => p != undefined) as Player[];
        } else {
            return (await team.captains.loadItems()).map(ttc => ttc.player).filter(p => p != undefined) as Player[];
        }
    }

    getAllTeams(populate = false): Promise<Array<Team>> {
        return this.orm.em.find(Team, {}, { populate });
    }

    getMetaTeams(): Promise<Array<Team>> {
        return this.orm.em.find(Team, { division: { name: "Meta" } });
    }

    getTeams(q: FilterQuery<Team>, populate = false): Promise<Array<Team>> {
        return this.orm.em.find(Team, Object.assign(q), { populate });
    }

    async createTeam(data: TeamInput): Promise<Team> {
        const team = new Team(data);
        await this.orm.em.persistAndFlush([team]);
        return team;
    }

    async flushTeam(team: Team): Promise<Team> {
        await this.orm.em.persistAndFlush(team);
        return team;
    }

    async populateTeam(team: Team, populate: Populate<Team>): Promise<Team> {
        return this.orm.em.populate(team, populate);
    }

    async updateTeam(data: EntityData<Team>, name: string): Promise<Team> {
        let team = await this.orm.em.findOneOrFail(Team, { name });
        team = Object.assign(team, data);
        await this.orm.em.persistAndFlush([team]);
        return team;
    }

    async getExtraSalaryCap(team: Team, league: League): Promise<number> {
        const cap = await this.salaryCapService.getSalaryCapByLeague(league);
        const teamSalary = await this.getTotalSalaryForTeam(team, league);
        return cap - teamSalary;
    }

    async resolveTeam(data: TeamResolvable, populate = false): Promise<Team | undefined> {
        // Teams are teams
        if (data instanceof Team) {
            return data;
        }

        if (data instanceof Role || data instanceof GuildChannel) {
            try {
                return this.getTeamByName(data.name);
            } catch {
                // don't care about this error
            }
        }

        // Name
        if (isNaN(Number(data)) && typeof data === "string") {
            try {
                return this.getTeamByName(data, populate);
            } catch {
                // don't care about this error
            }
        }

        // MLEID, Discord ID?
        if (!isNaN(Number(data))) {
            try {
                return this.getTeamByMLEID(data as number);
            } catch {
                // don't care about this error
            }
            try {
                return this.getTeamByPlayerDiscordId(data as string);
            } catch {
                // don't care about this error
            }
        }
    }

    async getTeamsByLeague(league: League, season?: number): Promise<Array<Team>> {
        season = season ?? (await this.seasonService.getCurrentSeason())?.seasonNumber;
        if (!season) {
            throw new Error("Missing Season Error: season not provided and current season not found");
        }

        const teams = (await this.getAllTeams()).filter(
            async e => await this.hasFixturesInLeagueAndSeason(e, league, season)
        );
        return teams;
    }

    async hasFixturesInLeagueAndSeason(team: Team, league: League, season?: number): Promise<boolean> {
        season = season ?? (await this.seasonService.getCurrentSeason())?.seasonNumber;
        if (!season) {
            throw new Error("Missing Season Error: season not provided and current season not found");
        }
        const qb = (this.orm.em as EntityManager)
            .createQueryBuilder(Fixture)
            .select("*")
            .where(
                {
                    series: {
                        league: league,
                    },
                    match: {
                        season: {
                            seasonNumber: season,
                        },
                    },
                    $or: [
                        {
                            home: {
                                name: team.name ?? team,
                            },
                        },
                        {
                            away: {
                                name: team.name ?? team,
                            },
                        },
                    ],
                },
                "$and"
            )
            .limit(1);

        const results = await qb.getResultList();
        return Boolean(results.length);
    }
}
