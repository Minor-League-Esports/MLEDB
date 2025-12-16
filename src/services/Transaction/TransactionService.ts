import {inject, injectable} from "inversify";
import {Team} from "../../models/db/Team/Team.type";
import {Player} from "../../models/db/Player/Player.type";
import {Role} from "../../models/db/Enums/Role";
import {TYPES} from "../types";
import {IPlayerService} from "../Player/PlayerService";
import {ITeamService} from "../Team/TeamService";
import {IEligibilityService} from "../Eligibility/EligibilityService";
import {Redis} from "ioredis";
import {ILogService} from "../Log/LogService";
import {FranchiseStaff, positionToString} from "../../models/db/Enums/FranchiseStaff";
import {IFranchiseStaffService} from "../FranchiseStaff/FranchiseStaffService";
import {IRosterLockService} from "../RosterLock/RosterLockService";
import {ISalaryCapService} from "../SalaryCap/SalaryCapService";
import {ILeagueService} from "../League/LeagueService";
import {League} from "../../models/db/Enums/League";

export type ReleaseDestination = "FA" | "RFA" | "Waivers" | false;

export interface ITransactionService {
    getOfferById(player: Player, id: number): Promise<ITransactionOffer | undefined>;
    
    getOfferByTeam(player: Player, team: Team): Promise<ITransactionOffer | undefined>;

    makeOffer(offerer: Player, signee: Player, team: Team, position?: FranchiseStaff): Promise<ITransactionOffer>;

    acceptOffer(player: Player, offer: ITransactionOffer): Promise<void>;

    clearOffer(player: Player, id: number): Promise<void>;

    getAllOffers(): Promise<Array<ITransactionOffer>>;

    clearAllOffers(): Promise<Array<ITransactionOffer>>;

    getAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>>;

    clearAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>>;

    /**
     * Discern the natural role for a newly signed player to occupy.
     */
    discernRole(team: Team, player: Player): Promise<Role>;

    /**
     * Sign a player to a team's provided role, or NONE if not provided.
     */
    signPlayer(player: Player, team: Team, role?: Role): Promise<void>;

    /**
     * Set a player's role to NONE, and send them to the provided destination, or leave them on their current team if false.
     */
    releasePlayer(player: Player, type?: ReleaseDestination): Promise<void>;

    /**
     * Appoint a player to the provided position, on the provided team.
     * If the team is different than the player's team, gracefully remove them from the previous team.
     */
    appointPlayer(player: Player, team: Team, position: FranchiseStaff): Promise<void>;

    /**
     * Remove a player from the provided staff position on their own team, if they hold it.
     */
    dismissPlayer(player: Player, position: FranchiseStaff): Promise<void>;

    /**
     * Perform verifications for signing a player, and return any errors.
     */
    verifySignPlayer(player: Player, team: Team, role?: Role): Promise<Array<string>>;

    /**
     * Perform verifications for releasing a player from a roster position, and return any errors.
     */
    verifyReleasePlayer(author: Player, releasee: Player, team: Team): Promise<Array<string>>;

    /**
     * Perform verifications for a player accepting an offer, and return any errors.
     */
    verifyAcceptOffer(player: Player, team: Team, date: Date): Promise<Array<string>>;

    /**
     * Perform verifications for appointing a player, and return any errors.
     */
    verifyAppointPlayer(author: Player, appointee: Player, team: Team, position: FranchiseStaff): Promise<Array<string>>;

    /**
     * Perform verifications for dismissing a player from a staff position, and return any errors.
     */
    verifyDismissPlayer(author: Player, dismissee: Player, team: Team): Promise<Array<string>>;

    /**
     * Perform verifications for claiming a player from Waivers, and return any errors.
     */
    verifyClaimPlayer(claimee: Player, team: Team): Promise<Array<string>>;
}

@injectable()
export class TransactionService implements ITransactionService {
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.LeagueService) leagueService: ILeagueService;
    @inject(TYPES.FranchiseStaffService) fss: IFranchiseStaffService;
    @inject(TYPES.EligibilityService) eligibilityService: IEligibilityService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.RosterLockService) rls: IRosterLockService;
    @inject(TYPES.TeamService) teamService: ITeamService;
    @inject(TYPES.SalaryCapService) scs: ISalaryCapService;

    async getOfferById(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: `${this.getPlayerkey(player)}:${id}*`});
            const offers: Array<ITransactionOffer> = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer) as ITransactionOffer;
                            offers.push(offer);
                        }
                    }
                }
            });
            stream.on("end", () => {
                if (offers.length > 1) {
                    throw new Error("Duplicate Franchise Transactions ID Error");
                }
                resolve(offers[0]);
            });
        });
    }

    async getOfferByTeam(player: Player, team: Team): Promise<ITransactionOffer | undefined> {
        const offers = await this.getAllOffersByPlayer(player);
        return offers.filter(e => e.team === team.name)[0];
    }

    async makeOffer(offerer: Player, signee: Player, team: Team, position?: FranchiseStaff): Promise<ITransactionOffer> {
        const offer: ITransactionOffer = {
            id: await this.getNewTransactionId(),
            team: team.name,
            signee: signee.id,
            offerer: offerer.id,
            position: position,
            timestamp: new Date().getTime()
        };
        await this.setOffer(this.getTransactionKey(signee, offer.id), offer);
        return offer;
    }

    async acceptOffer(player: Player, offer: ITransactionOffer): Promise<void> {
        await this.clearOffer(player, offer.id);

        const newTeam = await this.teamService.getTeamByName(offer.team, ["players", "franchiseManager"]);
        offer.position
            ? await this.appointPlayer(player, newTeam, offer.position)
            : await this.signPlayer(player, newTeam, await this.discernRole(newTeam, player));
    }

    async clearOffer(player: Player, id: number): Promise<void> {
        const offer = await this.getOfferById(player, id);
        if (offer) {
            try {
                await this.ls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Deleted");
                await this.redis.del(this.getTransactionKey(player, id));
            }
            catch (e) {
                if (!(e instanceof Error)) throw e;
                await this.ls.reportException(e, "Error while trying to clear transaction offer");
            }
        }
    }

    async getAllOffers(): Promise<Array<ITransactionOffer>> {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: `${this.getKey()}:*`});
            const offers: Array<ITransactionOffer> = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer) as ITransactionOffer;
                            offers.push(offer);
                        }
                    }
                }
            });
            stream.on("end", () => {
                resolve(offers);
            });
        });
    }

    async clearAllOffers(): Promise<Array<ITransactionOffer>> {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: `${this.getKey()}:*`});
            const offers: Array<ITransactionOffer> = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        await this.redis.del(key);

                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer) as ITransactionOffer;
                            offers.push(offer);
                        }
                    }
                }
            });
            stream.on("end", async () => {
                resolve(offers);
            });
        });
    }

    async getAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>> {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: `${this.getPlayerkey(player)}:*`});
            const offers: Array<ITransactionOffer> = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer) as ITransactionOffer;
                            offers.push(offer);
                        }
                    }
                }
            });
            stream.on("end", () => {
                resolve(offers);
            });
        });
    }

    async clearAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>> {
        const offers = await this.getAllOffersByPlayer(player);
        for (const offer of offers) {
            await this.clearOffer(player, offer.id);
        }
        return offers;
    }

    async discernRole(team: Team, player: Player): Promise<Role> {
        const players = await this.teamService.getPlayers(team, player.league);
        const maxRosterSize = await this.leagueService.getMaxRosterSize(player.league);
        switch (true) {
            case !players.find(e => e.role === Role.PlayerA):
                return maxRosterSize < 1 ? Role.NONE : Role.PlayerA;

            case !players.find(e => e.role === Role.PlayerB):
                return maxRosterSize < 2 ? Role.NONE : Role.PlayerB;

            case !players.find(e => e.role === Role.PlayerC):
                return maxRosterSize < 3 ? Role.NONE : Role.PlayerC;

            case !players.find(e => e.role === Role.PlayerD):
                return maxRosterSize < 4 ? Role.NONE : Role.PlayerD;

            case !players.find(e => e.role === Role.PlayerE):
                return maxRosterSize < 5 ? Role.NONE : Role.PlayerE;

            case !players.find(e => e.role === Role.PlayerF):
                return maxRosterSize < 6 ? Role.NONE :  Role.PlayerF;

            case !players.find(e => e.role === Role.PlayerG):
                return maxRosterSize < 7 ? Role.NONE :  Role.PlayerG;

            case !players.find(e => e.role === Role.PlayerH):
                return maxRosterSize < 8 ? Role.NONE :  Role.PlayerH;

            default:
                return Role.NONE;
        }
    }

    async signPlayer(player: Player, team: Team, role: Role = Role.NONE): Promise<void> {
        await this.playerService.updatePlayer({team: team.name, role: role}, player.id);
    }

    async releasePlayer(player: Player, to: ReleaseDestination = "Waivers"): Promise<void> {
        // If player is leaving their team (not just losing active roster role),
        // remove them from all franchise staff positions first
        if (to !== false) {
            const currentTeam = player.team;
            const metaTeams = ["FA", "RFA", "Waivers"];

            // Only clean up staff positions if they're currently on a real team
            if (!metaTeams.includes(currentTeam.name)) {
                await this.fss.removePlayerFromFranchiseStaff(player, currentTeam);
            }
        }

        if (to === false) {
            await this.playerService.updatePlayer({role: Role.NONE}, player.id);
        }
        else {
            await this.playerService.updatePlayer({team: to, role: Role.NONE}, player.id);
        }
    }

    async appointPlayer(player: Player, team: Team, position: FranchiseStaff): Promise<void> {
        if (player.team.name !== team.name) {
            await this.signPlayer(player, team);
        }
        await this.fss.assignFranchiseStaff(player.team, player, position);
    }

    async dismissPlayer(player: Player, position: FranchiseStaff): Promise<void> {
        const fsm = await this.fss.getPositionsByPlayer(player.team, player);
        if (fsm.find(e => e === position)) {
            await this.fss.unassignFranchiseStaff(player.team, position, player);
        }
    }

    async verifySignPlayer(player: Player, team: Team, role?: Role): Promise<Array<string>> {
        const promises: Array<Promise<string | undefined>> = [];
        promises.push(this.verifications.isEligible(player));
        promises.push(this.verifications.isUnderSalary(team, player));
        promises.push(this.verifications.isFaOrSameTeam(team, player));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isUnderRosterSize(team, player));
        promises.push(this.verifications.isOnlyOfferFromTeam(team, player));
        if (role) {
            promises.push(this.verifications.isVacantSlot(team, player.league, role));
        }
        const errors = (await Promise.all(promises)).filter(e => e) as Array<string>;
        return errors;
    }

    async verifyReleasePlayer(author: Player, releasee: Player, team: Team): Promise<Array<string>> {
        const promises: Array<Promise<string | undefined>> = [];
        promises.push(this.verifications.isSameTeam(author, releasee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isAllowedToDismissPosition(author, releasee, team));
        const errors = (await Promise.all(promises)).filter(e => e) as Array<string>;
        return errors;
    }

    async verifyAcceptOffer(player: Player, team: Team, date: Date): Promise<Array<string>> {
        const promises: Array<Promise<string | undefined>> = [];
        promises.push(this.verifications.isEligible(player));
        promises.push(this.verifications.isUnderSalary(team, player));
        promises.push(this.verifications.isFaOrSameTeam(team, player));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isUnderRosterSize(team, player));
        promises.push(this.verifications.isBeforeTimeout(player, date));
        const errors = (await Promise.all(promises)).filter(e => e) as Array<string>;
        return errors;
    }

    async verifyAppointPlayer(author: Player, appointee: Player, team: Team, position: FranchiseStaff): Promise<Array<string>> {
        const promises: Array<Promise<string | undefined>> = [];
        promises.push(this.verifications.isFaOrSameTeam(team, appointee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isOnlyOfferFromTeam(team, appointee));
        promises.push(this.verifications.isUnderPositionSize(team, position));
        promises.push(this.verifications.isAllowedToAppointPosition(author, position, team));
        promises.push(this.verifications.isLegalCombinationOfPositions(team, appointee, position));
        const errors = (await Promise.all(promises)).filter(e => e) as Array<string>;
        return errors;
    }

    async verifyDismissPlayer(author: Player, dismissee: Player, team: Team): Promise<Array<string>> {
        const promises: Array<Promise<string | undefined>> = [];
        promises.push(this.verifications.isSameTeam(author, dismissee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isAllowedToDismissPosition(author, dismissee, team));
        const errors = (await Promise.all(promises)).filter(e => e) as Array<string>;
        return errors;
    }

    async verifyClaimPlayer(claimee: Player, team: Team): Promise<Array<string>> {
        const promises: Array<Promise<string | undefined>> = [];
        promises.push(this.verifications.isEligible(claimee));
        promises.push(this.verifications.isOnWaivers(claimee));
        promises.push(this.verifications.isUnderSalary(team, claimee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isUnderRosterSize(team, claimee));
        const errors = (await Promise.all(promises)).filter(e => e) as Array<string>;
        return errors;
    }

    /////////////////////////////////////////////

    private getKey(): string {
        return "transactions";
    }

    private getPlayerkey(player: Player): string {
        return `${this.getKey()}:${player.id}`;
    }

    private getTransactionKey(player: Player, id: number): string {
        return `${this.getPlayerkey(player)}:${id}`;
    }

    private async getNewTransactionId(): Promise<number> {
        const current = await this.redis.get(`${this.getKey()}_id`) ?? 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}_id`, next);
        return next;
    }

    private async setOffer(key: string, offer: ITransactionOffer): Promise<void> {
        await this.ls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Saved");
        await this.redis.set(key, JSON.stringify(offer));
    }

    private verifications = {
        isFa: async (player: Player): Promise<string | undefined> => {
            if (player.team.name !== "FA") {
                return `${player.name} must be a Free Agent.`;
            }
        },

        isEligible: async (player: Player): Promise<string | undefined> => {
            if (!await this.eligibilityService.isEligible(player)) {
                return `${player.name} is not eligible.`;
            }
        },

        isSameTeam: async (player1: Player, player2: Player): Promise<string | undefined> => {
            if (player1.team.name !== player2.team.name) {
                return `${player2.name} is not on ${player1.name}'s team.`;
            }
        },

        isVacantSlot: async (team: Team, league: League, role: Role): Promise<string | undefined> => {
            const players = await this.teamService.getPlayers(team, league);
            if (players.find(e => e.role === role)) {
                return `${role} is occupied by another player.`;
            }
        },

        isUnderSalary: async (team: Team, player: Player): Promise<string | undefined> => {
            // Check to see if the team's cap hit is over the cap after the signing, 
            // and if yes, check to see if the player increased the cap hit.
            const salaryCap = await this.scs.getSalaryCapByLeague(player.league);
            const newCapHit = await this.scs.getNewCapHit(team, player);
            if (newCapHit > salaryCap) {
                const overBy = newCapHit - salaryCap;
                return `${player.name} is ${overBy.toFixed(1)} salary too expensive for the ${team.name}.`;
            }
        },

        isOnWaivers: async (player: Player): Promise<string | undefined> => {
            if (player.team.name !== "Waivers") {
                return `${player.name} is not on Waivers.`;
            }
        },

        isFaOrSameTeam: async (team: Team, player: Player): Promise<string | undefined> => {
            if (player.team.name !== "FA" && player.team.name !== team.name) {
                return `${player.name} must be on your team or a Free Agent.`;
            }
        },

        isNotRosterLock: async (): Promise<string | undefined> => {
            if (await this.rls.isRosterLocked()) {
                return "Rosters are currently locked.";
            }
        },

        isBeforeTimeout: async (player: Player, offerDate: Date): Promise<string | undefined> => {
            const now = new Date();
            offerDate.setDate(offerDate.getDate() + 1);
            if (now.getTime() > offerDate.getTime()) {
                return `${player.name}'s transaction was processed longer than 24 hours later.`;
            }
        },

        isUnderRosterSize: async (team: Team, player: Player): Promise<string | undefined> => {
            const role = await this.discernRole(team, player);
            if (role === Role.NONE) {
                return `The ${team.name} have no vacant slots for ${player.name}.`;
            }
        },

        isUnderPositionSize: async (team: Team, position: FranchiseStaff): Promise<string | undefined> => {
            switch (position) {
                case FranchiseStaff.FRANCHISE_MANAGER:
                    if (team.franchiseManager) {
                        return `Teams can only have one ${positionToString(position)}.`;
                    }
                    break;
                
                case FranchiseStaff.GENERAL_MANAGER:
                    if (team.generalManager) {
                        return `Teams can only have one ${positionToString(position)}.`;
                    }
                    break;
                
                case FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                    if ((await this.fss.getAssitantGeneralManagers(team)).length >= 2) {
                        return `Teams can only have two ${positionToString(position)}s.`;
                    }
                    break;
                
                case FranchiseStaff.CAPTAIN:
                    if ((await this.fss.getCaptains(team)).length >= 4) {
                        return `Teams can only have four ${positionToString(position)}s.`;
                    }
                    break;
                
                case FranchiseStaff.PR_SUPPORT:
                    if (team.prSupport) {
                        return `Teams can only have one ${positionToString(position)}.`;
                    }
                    break;

                default:
                    return `${positionToString(position)} is not a valid position to offer.`;
            }
        },

        isOnlyOfferFromTeam: async (team: Team, player: Player): Promise<string | undefined> => {
            const offers = await this.getAllOffersByPlayer(player);
            return offers.filter(e => e.team === team.name).length
                ? `${player.name} already has an open offer from the ${team.name}.`
                : undefined;
        },

        isAllowedToAppointPosition: async (author: Player, position: FranchiseStaff, team: Team): Promise<string | undefined> => {
            const authorPosition = await this.fss.getHighestStaffPosition(team, author);
            // if this isn't yourself, then you need to be able to affect the player's position
            if (!(await this.fss.canPositionAffectPosition(authorPosition, position))) {
                return `${author.name} cannot create transactions for the ${positionToString(position)} position.`;
            }
        },

        isAllowedToDismissPosition: async (author: Player, dismissee: Player, team: Team): Promise<string | undefined> => {
            // you can always dismiss yourself 
            if (author.id === dismissee.id) {
                return;
            }
            const [authorPosition, dismisseePosition] = await Promise.all([
                this.fss.getHighestStaffPosition(team, author),
                this.fss.getHighestStaffPosition(team, dismissee)
            ]);
            // if this isn't yourself, then you need to be able to affect the player's position
            if (!(await this.fss.canPositionAffectPosition(authorPosition, dismisseePosition))) {
                return `${author.name} cannot create transactions for players in the ${positionToString(dismisseePosition)} position.`;
            }
        },

        isLegalCombinationOfPositions: async (team: Team, player: Player, position: FranchiseStaff): Promise<string | undefined> => {
            const highestPosition = await this.fss.getHighestStaffPosition(team, player);
            if (!this.fss.positionCanAlsoHold[highestPosition].includes(position)) {
                return `A player cannot be ${positionToString(highestPosition)} and then assume a ${positionToString(position)} role.`;
            }
        }
    };
}

export interface ITransactionOffer {
    id: number;
    team: string;
    signee: number;
    offerer: number;
    timestamp: number;

    position?: FranchiseStaff;
    deniedReason?: Array<string>;
}
