import {injectable, inject} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Player} from "../../models/db/Player/Player.type";
import {Team} from "../../models/db/Team/Team.type";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {IPlayerService} from "../Player/PlayerService";
import {ISeriesService} from "../Series/SeriesService";
import {ITeamService} from "../Team/TeamService";
import {ITransactionService} from "../Transaction/TransactionService";
import {ILogService} from "../Log/LogService";
import {IContextService} from "../Context/ContextService";
import {IDateTimeService} from "../DateTime/DateTimeService";
import {add, isWithinInterval, nextMonday} from "date-fns";
import {IPlayerHistoryService} from "../PlayerHistory/PlayerHistoryService";

export interface IWaiverService {
    getAllClaims(): Promise<Array<IClaim>>;

    createClaim(submitter: Player, player: Player, priority: number): Promise<IClaim>;

    deleteClaim(claim: IClaim): Promise<boolean>;

    saveClaim(claim: IClaim): Promise<boolean>;

    getClaimsString(claims: Array<IClaim>, includeTeam?: boolean): Promise<string>;

    validateClaim(player: Player, team: Team, priority: number, date?: Date): Promise<Array<string> | undefined>;

    getWaiverTeams(league: League): Promise<Array<IWaiverTeam>>;

    /**
     * Return all players modified during processing.
     */
    processWaivers(): Promise<Array<Player>>;
}

@injectable()
export class WaiverService implements IWaiverService {
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.ContextService) cs: IContextService;
    @inject(TYPES.DateTimeService) dts: IDateTimeService;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.PlayerService) ps: IPlayerService;
    @inject(TYPES.PlayerHistoryService) phs: IPlayerHistoryService;
    @inject(TYPES.SeriesService) ss: ISeriesService;
    @inject(TYPES.TeamService) teamService: ITeamService;
    @inject(TYPES.TransactionService) transactionService: ITransactionService;

    async getAllClaims(): Promise<IClaim[]> {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: `${this.getKey()}:*`});
            const claims: Array<IClaim> = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedClaim = await this.redis.get(key);
                        if (serializedClaim) {
                            const offer = JSON.parse(serializedClaim) as IClaim;
                            claims.push(offer);
                        }
                    }
                }
            });
            stream.on("end", () => {
                resolve(claims);
            });
        });
    }

    async createClaim(submitter: Player, player: Player, priority: number): Promise<IClaim> {
        return {
            teamName: submitter.team.name ?? submitter.team, // ???????? no idea why the name isn't always defined, I populate the team when I fetch the submitter
            playerId: player.id,
            league: player.league,
            priority: priority,

            id: await this.getNewClaimId(),
            submitter: submitter.id,
            timestamp: new Date().getTime()
        };
    }

    async deleteClaim(claim: IClaim): Promise<boolean> {
        return Boolean(await this.redis.del(this.getClaimKey(claim)));
    }

    async saveClaim(claim: IClaim): Promise<boolean> {
        return Boolean(await this.redis.set(this.getClaimKey(claim), JSON.stringify(claim)));
    }

    async getClaimsString(claims: Array<IClaim>, includeTeam = false): Promise<string> {
        return (await Promise.all(claims.map(async e => {
            const p = await this.ps.getPlayerById(e.playerId);
            return `\`[${e.priority.toString().padStart(3, " ")}] [${p.salary.toFixed(1).padStart(4, "0")}]\`${includeTeam ? ` [${e.teamName}] ` : " "}<@${p.discordId}>`;
        }))).join("\n");
    }

    private async isClaimable(player: Player): Promise<string | undefined> {
        return player.team.name !== "Waivers"
            ? `${player.name} is not on Waivers.`
            : undefined;
    }

    private async isLegalPriority(priority: number, team: Team, league: League): Promise<string | undefined> {
        if (priority < 1 || priority > 100) {
            return `Priority of ${priority} is not between 1 and 100 inclusive.`;
        }
        else {
            const claims = await this.getAllClaims();
            if (claims.filter(e => e.teamName === team.name && e.league === league && e.priority === priority).length) {
                return `Claim with Priority ${priority} already exists.`;
            }
        }
    }

    private async isClaimPeriod(date: Date = new Date()): Promise<string | undefined> {
        const lastMonday = add(nextMonday(date), {days: -7});
        if (!isWithinInterval(date, {
            start: add(lastMonday, {days: 1, hours: 16}), // this Tuesday, 12pm Eastern
            end: add(lastMonday, {days: 3, hours: 16}) // this Thursday, 12pm Eastern
        })) {
            return "It is not currently between Tuesday, 12pm Eastern and Thursday, 12pm Eastern.";
        }
    }

    private async isPlayerOnCurrentWaiverPeriod(player: Player, date: Date = new Date()): Promise<string | undefined> {
        const history = (await this.phs.getPlayerHistories({
            mleid: player.mleid,
            team: "Waivers"
        }))
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .shift();
        if (!history) {
            return `${player.name} is not on Waivers.`;
        }
        
        const lastMonday = add(nextMonday(date), {days: -7});

        if (!isWithinInterval(history.timestamp, {
            start: add(lastMonday, {
                days: -6, // last Tuesday
                hours: 16 // 1600 UTC === 1200 Eastern
            }),
            end: add(lastMonday, {
                days: 1, // this Tuesday
                hours: 16
            })
        })) {
            return `${player.name} is not on the current Waiver period.`;
        }
    }

    private async teamHasLeague(team: Team, league: League): Promise<string | undefined> {
        if (await this.teamService.hasFixturesInLeagueAndSeason(team, league)) {
            return `${team.name} do not appear to have a team in ${league}.`;
        }
    }

    async validateClaim(player: Player, team: Team, priority: number, date: Date = new Date()): Promise<Array<string> | undefined> {
        const validations = await Promise.all([
            this.isClaimable(player),
            this.isLegalPriority(priority, team, player.league),
            this.isClaimPeriod(date),
            this.teamHasLeague(team, player.league),
            this.isPlayerOnCurrentWaiverPeriod(player, date)
        ]);
        const errors = (await Promise.all(validations)).filter(e => e);
        if (errors.length) {
            return errors as Array<string>;
        }
    }

    async getWaiverTeams(league: League): Promise<IWaiverTeam[]> {
        const teams: Array<IWaiverTeam> = [];
        const claims = (await this.getAllClaims()).filter(e => e.league === league);
        for (const claim of claims) {
            if (!teams.find(e => e.teamName === claim.teamName)) {
                teams.push({
                    teamName: claim.teamName,
                    claims: 0,
                    winPercent: 0 // TODO: get actual win%
                });
            }
        }
        return teams;
    }

    async processWaivers(): Promise<Array<Player>> {
        // TODO: this is only here to bypass roster lock for testing
        // roster lock currently prevents waivers from working
        // set the LO flag in the current namespace
        await this.cs.set("isLO", true);

        const allClaims = await this.getAllClaims();
        const claimedPlayers: Array<Player> = [];
        const leagues = [
            League.FOUNDATION,
            League.ACADEMY,
            League.CHAMPION,
            League.MASTER,
            League.PREMIER
        ];

        // for each league
        for (const league of leagues) {
            await this.ls.log(`WAIVERS: ${league}`);
            let leagueClaims = allClaims.filter(e => e.league === league);
            const leaguePlayers = await this.ps.getPlayers({league: league, team: {name: "Waivers"}}, ["team"]);

            // array of all teams with a claim in this league
            // sorted by claim priority
            const leagueTeams = (await this.getWaiverTeams(league)).sort(this.sortWaiverTeams);
            let count = 0;
            while (leagueTeams.length) {
                await this.ls.log(`WAIVERS: Loop ${count++}`);

                // filter out claimed player claims
                leagueClaims = leagueClaims.filter(c => !claimedPlayers.find(p => p.id === c.playerId));

                // sort teams
                leagueTeams.sort(this.sortWaiverTeams);

                // get the team with the next claim
                const waiverTeam = leagueTeams.shift();
                if (!waiverTeam) {
                    await this.ls.log("WAIVERS: No team with claim found.");
                    continue;
                }
                await this.ls.log(waiverTeam, "WAIVERS: Processing claim.");
                const team = await this.teamService.getTeamByName(waiverTeam.teamName, ["players"]);

                // get the team's claims
                const teamClaims = leagueClaims
                    .filter(e => e.teamName === waiverTeam.teamName)
                    .sort((a, b) => b.priority - a.priority);

                // get the team's highest priority claim
                const claim = teamClaims.shift();
                if (!claim) {
                    await this.ls.log(`WAIVERS: ${team.name}'s claim not found.`);
                    continue;
                }

                // delete the claim from redis because we're processing it literally right now
                await this.deleteClaim(claim);

                // player has not been modified yet,
                // claim the player to the team
                const claimee = leaguePlayers.find(e => e.id === claim.playerId);
                if (!claimee) {
                    await this.ls.log(`WAIVERS: ${team.name}'s claim's player not found.`);
                    continue;
                }

                // create a new offer, which verifies the transaction automatically
                const claimer = await this.ps.getPlayerById(claim.submitter);
                const offer = await this.transactionService.makeOffer(claimer, claimee, team, "CLAIM");

                // if the offer is denied, log it
                // otherwise, auto-accept it
                if (offer.deniedReason) {
                    await this.ls.warn(offer.deniedReason.join("\n"), `${offer.team} failed to claim ${claimee.name} off Waivers.`);
                }
                else {
                    await this.transactionService.acceptOffer(claimee, offer.id);
                    claimedPlayers.push(claimee);
                    await this.ls.log(JSON.stringify(waiverTeam, null, 2), `${offer.team} has claimed ${claimee.name} off Waivers.`);
                }

                // if the team has more claims, put them back
                if (teamClaims.length) {
                    await this.ls.log(`WAIVERS: ${team.name} has more claims, going back into queue.`);
                    waiverTeam.claims += 1;
                    leagueTeams.push(waiverTeam);
                }
            }
        }
        
        return claimedPlayers;
    }

    //////////////////////////////////////////

    private getKey(): string {
        return "waivers";
    }

    private getClaimKey(claim: IClaim): string {
        return `${this.getKey()}:${claim.id}`;
    }

    private async getNewClaimId(): Promise<number> {
        const current = await this.redis.get(`${this.getKey()}_id`) ?? 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}_id`, next);
        return next;
    }

    /**
     * First by number of claims, then by win percentage.
     */
    private sortWaiverTeams(a: IWaiverTeam, b: IWaiverTeam): number {
        if (a.claims !== b.claims) {
            return a.claims - b.claims;
        }
        else if (a.winPercent !== b.winPercent) {
            return a.winPercent - b.winPercent;
        }
        else {
            return 0;
        }
    }
}

export type ClaimFilter = Player | Team | League;

export interface IClaim {
    teamName: string;
    playerId: number;
    league: League;
    priority: number;

    id: number;
    submitter: number;
    timestamp: number;
}

export interface IWaiverTeam {
    teamName: string;
    claims: number;
    winPercent: number;
}
