import { injectable, inject } from "inversify";
import { League } from "../../models/db/Enums/League";
import { Player } from "../../models/db/Player/Player.type";
import { Team } from "../../models/db/Team/Team.type";
import { TYPES } from "../types";
import { Redis } from "ioredis";
import { IPlayerService } from "../Player/PlayerService";
import { ISeriesService } from "../Series/SeriesService";
import { ITeamService } from "../Team/TeamService";
import { ITransactionService } from "../Transaction/TransactionService";
import { ILogService } from "../Log/LogService";
import { IContextService } from "../Context/ContextService";
import { IDateTimeService } from "../DateTime/DateTimeService";
import { add, isWithinInterval, nextMonday, setHours, setMinutes, setSeconds } from "date-fns";
import { IPlayerHistoryService } from "../PlayerHistory/PlayerHistoryService";
import { IDraftOrderService } from "../DraftOrder/DraftOrderService";
import { ISeasonService } from "../Season/SeasonService";
import { IDiscordEmbedService, IEmbedOpts } from "../DiscordEmbedService/DiscordEmbedService";
import { IBrandingService } from "../Branding/BrandingService";
import { IChannelMapService } from "../ChannelMap/ChannelMapService";
import { ChannelType } from "../../models/db/Enums/ChannelType";
import { Client } from "@typeit/discord";
import { TextChannel } from "discord.js";
import { IStandingsService } from "../Standings/StandingsService";
import { Mode } from "../../models/db/Enums/Mode";

export interface IWaiverService {
    getAllClaims(): Promise<Array<IClaim>>;

    createClaim(submitter: Player, player: Player, priority: number): Promise<IClaim>;

    deleteClaim(claim: IClaim): Promise<boolean>;

    deleteAllClaims(): Promise<void>;

    saveClaim(claim: IClaim): Promise<boolean>;

    getClaimPeriod(date?: Date): Promise<Interval>;

    getClaimsString(claims: Array<IClaim>, includeTeam?: boolean): Promise<string>;

    getClaimsAuthorString(claims: Array<IClaim>): Promise<string>;

    getClaimEmbedOpts(claims: Array<IClaim>): Promise<Array<IEmbedOpts>>;

    validateClaim(player: Player, team: Team, priority: number, date?: Date): Promise<Array<string> | undefined>;

    getWaiverTeams(league: League): Promise<Array<IWaiverTeam>>;

    /**
     * Return all players modified during processing.
     */
    processWaivers(date?: Date): Promise<Array<Player>>;

    sortWaiverTeamsByStandings(a: IWaiverTeam, b: IWaiverTeam): number;

    sortWaiverTeamsByDraftOrder(a: IWaiverTeam, b: IWaiverTeam): number;
}

@injectable()
export class WaiverService implements IWaiverService {
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.BrandingService) bs: IBrandingService;
    @inject(TYPES.ContextService) cs: IContextService;
    @inject(TYPES.ChannelMapService) cms: IChannelMapService;
    @inject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @inject(TYPES.DateTimeService) dts: IDateTimeService;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.PlayerService) ps: IPlayerService;
    @inject(TYPES.PlayerHistoryService) phs: IPlayerHistoryService;
    @inject(TYPES.SeriesService) ss: ISeriesService;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.StandingsService) standingsService: IStandingsService;
    @inject(TYPES.TeamService) teamService: ITeamService;
    @inject(TYPES.TransactionService) transactionService: ITransactionService;
    @inject(TYPES.DraftOrderService) dos: IDraftOrderService;

    async getAllClaims(): Promise<IClaim[]> {
        return new Promise(resolve => {
            const stream = this.redis.scanStream({
                match: `${this.getKey()}:*`,
            });
            const claims: Array<IClaim> = [];
            stream.on("data", async keys => {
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
            timestamp: new Date().getTime(),
        };
    }

    async deleteClaim(claim: IClaim): Promise<boolean> {
        return Boolean(await this.redis.del(this.getClaimKey(claim)));
    }

    async deleteAllClaims(): Promise<void> {
        const claims = await this.getAllClaims();
        for (const claim of claims) {
            await this.deleteClaim(claim);
        }
    }

    async saveClaim(claim: IClaim): Promise<boolean> {
        return Boolean(await this.redis.set(this.getClaimKey(claim), JSON.stringify(claim)));
    }

    async getClaimsString(claims: Array<IClaim>, includeTeam = false): Promise<string> {
        return (
            await Promise.all(
                claims.map(async e => {
                    const p = await this.ps.getPlayerById(e.playerId);
                    return `\`[${e.priority.toString().padStart(3, " ")}] [${p.salary.toFixed(1).padStart(4, "0")}]\`${
                        includeTeam ? ` [${e.teamName}] ` : " "
                    }${p.name} | <@${p.discordId}>`;
                })
            )
        ).join("\n");
    }

    async getClaimsAuthorString(claims: Array<IClaim>): Promise<string> {
        return (
            await Promise.all(
                claims.map(async e => {
                    const p = await this.ps.getPlayerById(e.playerId);
                    return `\`[${p.salary.toFixed(1).padStart(4, "0")}]\` ${p.name} | <@${p.discordId}> -> **${
                        e.teamName
                    }**`;
                })
            )
        ).join("\n");
    }

    async getClaimEmbedOpts(claims: Array<IClaim>): Promise<Array<IEmbedOpts>> {
        const optsArr: Array<IEmbedOpts> = [];
        for (const league of [League.FOUNDATION, League.ACADEMY, League.CHAMPION, League.MASTER, League.PREMIER]) {
            const leagueClaims = claims
                .filter(e => e.league === league)
                .sort((a, b) => {
                    if (a.teamName !== b.teamName) {
                        return a.teamName < b.teamName ? -1 : 1;
                    }
                    return b.priority - a.priority;
                });

            optsArr.push({
                title: `${await this.bs.toProperCase(league)} Waiver Claims`,
                desc: leagueClaims.length ? await this.getClaimsAuthorString(leagueClaims) : "*No claims*",
                league: league,
                includeFooter: false,
            });
        }

        return optsArr;
    }

    async getClaimPeriod(date: Date = new Date()): Promise<Interval> {
        let lastMonday = add(nextMonday(date), { days: -7 });
        // make it midnight becase we add hours later
        lastMonday = setHours(lastMonday, 0);
        lastMonday = setMinutes(lastMonday, 0);
        lastMonday = setSeconds(lastMonday, 0);

        console.log(date, add(lastMonday, { days: 1, hours: 16 }), add(lastMonday, { days: 4, hours: 18 }));
        return {
            start: add(lastMonday, { days: 1, hours: 16 }), // this Tuesday
            end: add(lastMonday, { days: 3, hours: 18 }), // this Thursday
        };
    }

    private async isClaimable(player: Player): Promise<string | undefined> {
        return player.team.name !== "Waivers" ? `${player.name} is not on Waivers.` : undefined;
    }

    private async isLegalPriority(priority: number, team: Team, league: League): Promise<string | undefined> {
        if (priority < 1 || priority > 100) {
            return `Priority of ${priority} is not between 1 and 100 inclusive.`;
        } else {
            const claims = await this.getAllClaims();
            if (
                claims.filter(e => e.teamName === team.name && e.league === league && Number(e.priority) === priority)
                    .length
            ) {
                return `Claim with Priority ${priority} already exists.`;
            }
        }
    }

    private async isClaimPeriod(date: Date = new Date()): Promise<string | undefined> {
        let lastMonday = add(nextMonday(date), { days: -7 });
        lastMonday = setHours(lastMonday, 16); // set to 12pm Eastern
        lastMonday = setMinutes(lastMonday, 0);
        lastMonday = setSeconds(lastMonday, 0);

        if (
            !isWithinInterval(date, {
                start: add(lastMonday, { days: 1 }), // this Tuesday
                end: add(lastMonday, { days: 3 }), // this Thursday
            })
        ) {
            return "It is not currently between Tuesday, 12pm Eastern and Thursday, 12pm Eastern.";
        }
    }

    private async isPlayerOnCurrentWaiverPeriod(player: Player, date: Date = new Date()): Promise<string | undefined> {
        const pHistory = (
            await this.phs.getPlayerHistories({
                mleid: player.mleid,
                team: "Waivers",
            })
        )
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .shift();

        if (!pHistory) {
            await this.ls.warn(
                `${player.name} is on Waivers and has no PlayerHistories`,
                "WARN: isPlayerOnCurrentWaiverPeriod"
            );
        }

        // if there is no player history and the player
        // was created within the waiver period,
        // they are on the current waiver period.
        const timeToCheck = pHistory ? pHistory.timestamp : player.created_at;
        if (!isWithinInterval(timeToCheck, await this.getClaimPeriod(date))) {
            return `${player.name} is not on the current Waiver period.`;
        }
    }

    // TODO: Need to verify that this is working properly because I don't think it is
    // For now, we're just asking franchises to respect that it doesn't work correctly
    private async teamHasLeague(team: Team, league: League): Promise<string | undefined> {
        if (await this.teamService.hasFixturesInLeagueAndSeason(team, league)) {
            return `${team.name} do not appear to have a team in ${league}.`;
        }
    }

    async validateClaim(
        player: Player,
        team: Team,
        priority: number,
        date: Date = new Date()
    ): Promise<Array<string> | undefined> {
        const validations = await Promise.all([
            this.isClaimable(player),
            this.isLegalPriority(priority, team, player.league),
            this.isClaimPeriod(date),
            // this.teamHasLeague(team, player.league),
            this.isPlayerOnCurrentWaiverPeriod(player, date),
        ]);
        const errors = (await Promise.all(validations)).filter(e => e);
        if (errors.length) {
            return errors as Array<string>;
        }
    }

    async getWaiverTeams(league: League): Promise<IWaiverTeam[]> {
        const teams: Array<IWaiverTeam> = [];
        // const claims = (await this.getAllClaims()).filter(e => e.league === league);
        const draftOrders = await this.dos.getDraftOrders({
            season: await this.seasonService.getCurrentSeason(),
            league: league,
            round: 1,
        });
        const season = await this.seasonService.getCurrentSeason();
        if (!season) {
            throw new Error("Missing season error: season not found");
        }

        const doublesStandings = await this.standingsService.getStandings(season.seasonNumber, Mode.DOUBLES, league);
        const standardStandings = await this.standingsService.getStandings(season.seasonNumber, Mode.STANDARD, league);

        const nonMetaTeams = await this.teamService.getTeams({
            division: {
                name: {
                    $ne: "Meta",
                },
            },
        });

        for (const team of nonMetaTeams) {
            const doublesStanding = doublesStandings.find(e => e.team === team.name);
            const standardStanding = standardStandings.find(e => e.team === team.name);
            teams.push({
                teamName: team.name,
                claims: 0,
                winPercent: Math.max(doublesStanding?.winPercent || 0, standardStanding?.winPercent ?? 0),
                draftOrder: draftOrders.find(e => (e.originalTeam?.name ?? e.originalTeam) === team.name)?.pick || 0,
            });
        }

        return teams;
    }

    async setAllWaiversPlayersToFa(): Promise<void> {
        const players = await this.ps.getPlayers({ team: { name: "Waivers" } }, ["team"]);
        for (const player of players) {
            await this.transactionService.releasePlayer(player, "FA");
        }
    }

    async processWaivers(date: Date = new Date()): Promise<Array<Player>> {
        // TODO: this is only here to bypass roster lock for testing
        // roster lock currently prevents waivers from working
        // set the LO flag in the current namespace
        await this.cs.set("isLO", true);

        const allClaims = await this.getAllClaims();
        const claimedPlayers: Array<Player> = [];
        const leagues = [League.FOUNDATION, League.ACADEMY, League.CHAMPION, League.MASTER, League.PREMIER];

        // post a list of all the claims for record keeping purposes
        const embedOpts = await this.getClaimEmbedOpts(allClaims);
        // TODO: this needs to be Adi's LO channel type, not on this branch
        const claimsChannelId = await this.cms.getChannelIdByType(ChannelType.FALLBACK);
        const claimsChannel = await this.discordClient.channels.fetch(claimsChannelId);
        if (claimsChannel && claimsChannel instanceof TextChannel) {
            for (const opts of embedOpts) {
                await claimsChannel.send(await this.des.getEmbed(opts));
            }
        }

        // for each league
        for (const league of leagues) {
            await this.ls.log(`WAIVERS: ${league}`);
            const processedClaims: Array<IClaim> = [];
            let leagueClaims = allClaims.filter(e => e.league === league);
            const leaguePlayers = await this.ps.getPlayers({ league: league, team: { name: "Waivers" } }, ["team"]);

            // array of all teams with a claim in this league
            // sorted by claim priority
            const teamsWithClaims = await this.getWaiverTeams(league);
            let count = 0;
            while (teamsWithClaims.length) {
                await this.ls.debug(`WAIVERS: Loop ${count++}`);

                // delete claims for players already claimed
                for (const claim of leagueClaims.filter(c => claimedPlayers.find(p => p.id === c.playerId))) {
                    await this.deleteClaim(claim);
                }

                // filter out claimed player claims and already processed claims
                leagueClaims = leagueClaims.filter(
                    c => !claimedPlayers.find(e => e.id === c.playerId) && !processedClaims.find(e => e.id === c.id)
                );

                // sort teams
                (await this.seasonService.getWeek(date)) >= 3
                    ? teamsWithClaims.sort(this.sortWaiverTeamsByStandings)
                    : teamsWithClaims.sort(this.sortWaiverTeamsByDraftOrder);

                console.log(JSON.stringify(teamsWithClaims, null, 2));

                // get the team with the next claim
                const claimingTeam = teamsWithClaims.shift();
                if (!claimingTeam) {
                    await this.ls.debug("WAIVERS: No team with claim found.");
                    continue;
                }
                await this.ls.debug(JSON.stringify(claimingTeam), "WAIVERS: Processing claim.");
                const team = await this.teamService.getTeamByName(claimingTeam.teamName, ["players"]);

                // get the team's claims
                const teamClaims = leagueClaims
                    .filter(e => e.teamName === claimingTeam.teamName)
                    .sort((a, b) => b.priority - a.priority);

                // get the team's highest priority claim
                const claim = teamClaims.shift();
                if (!claim) {
                    await this.ls.debug(`WAIVERS: ${team.name}'s claim not found.`);
                    continue;
                }

                // delete the claim from redis because we're processing it literally right now
                processedClaims.push(claim);
                await this.deleteClaim(claim);

                // player has not been modified yet,
                // claim the player to the team
                const claimee = leaguePlayers.find(e => e.id === claim.playerId);
                if (!claimee) {
                    await this.ls.debug(`WAIVERS: ${team.name}'s claim's player not found.`);
                    continue;
                }

                // if signing this player would generate an error, cancel
                // otherwise, sign the player
                const errors = await this.transactionService.verifyClaimPlayer(claimee, team);
                if (errors.length) {
                    await this.ls.warn(errors.join("\n"), `${team.name} failed to claim ${claimee.name} off Waivers.`);
                } else {
                    await this.transactionService.signPlayer(
                        claimee,
                        team,
                        await this.transactionService.discernRole(team, claimee)
                    );
                    claimedPlayers.push(claimee);
                    await this.ls.debug(
                        JSON.stringify(claimingTeam, null, 2),
                        `${team.name} has claimed ${claimee.name} off Waivers.`
                    );
                }

                // if the team has more claims, put them back
                if (teamClaims.length) {
                    await this.ls.debug(`WAIVERS: ${team.name} has more claims, going back into queue.`);
                    claimingTeam.claims += 1;
                    teamsWithClaims.push(claimingTeam);
                }
            }
        }

        await this.deleteAllClaims();
        await this.setAllWaiversPlayersToFa();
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
        const current = (await this.redis.get(`${this.getKey()}_id`)) ?? 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}_id`, next);
        return next;
    }

    /**
     * First by number of claims, then by win percentage.
     */
    sortWaiverTeamsByStandings(a: IWaiverTeam, b: IWaiverTeam): number {
        if (a.claims !== b.claims) {
            return a.claims - b.claims;
        } else if (a.winPercent !== b.winPercent) {
            return Number(a.winPercent) - Number(b.winPercent);
        } else {
            return 0;
        }
    }

    /**
     * First by number of claims, then by inverse lottery order (draft pick original owner)
     */
    sortWaiverTeamsByDraftOrder(a: IWaiverTeam, b: IWaiverTeam): number {
        if (a.claims !== b.claims) {
            return a.claims - b.claims;
        } else if (a.draftOrder !== b.draftOrder) {
            return Number(b.draftOrder) - Number(a.draftOrder);
        } else {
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
    draftOrder: number;
}
