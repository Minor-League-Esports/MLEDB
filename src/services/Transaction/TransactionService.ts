import {inject, injectable} from "inversify";
import {Team} from "../../models/db/Team/Team.type";
import {Player} from "../../models/db/Player/Player.type";
import {Role} from "../../models/db/Enums/Role";
import {TYPES} from "../types";
import {IPlayerService} from "../Player/PlayerService";
import {ITeamService} from "../Team/TeamService";
import {PlayerInput} from "../../models/db/Player/Player.inputs";
import {IEligibilityService} from "../Eligibility/EligibilityService";
import {Redis} from "ioredis";
import {ILogService} from "../Log/LogService";
import {FranchiseStaff, positionToString} from "../../models/db/Enums/FranchiseStaff";
import {IFranchiseStaffService} from "../FranchiseStaff/FranchiseStaffService";
import {IRosterLockService} from "../RosterLock/RosterLockService";
import {ISalaryCapService} from "../SalaryCap/SalaryCapService";

export type Transaction = "APPOINT" | "CLAIM" | "LO" | "OFFER" | "SIGN";

export type ReleaseDestination = "FA" | "RFA" | "Waivers" | Team | false;

export interface ITransactionService {
    verifyTransaction(offer: ITransactionOffer, player: Player, team: Team, date?: Date): Promise<Array<string> | undefined>;

    signPlayer(player: Player, team: Team, role?: Role): Promise<void>;

    releasePlayer(player: Player, type?: ReleaseDestination): Promise<void>;

    getOfferByTeam(player: Player, team: Team): Promise<ITransactionOffer | undefined>;

    makeOffer(offerer: Player, signee: Player, team: Team, type?: Transaction, position?: FranchiseStaff): Promise<ITransactionOffer>;

    acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    clearOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    getAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>>;

    clearAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>>;

    getAllOffers(): Promise<Array<ITransactionOffer>>;

    clearAllOffers(): Promise<Array<ITransactionOffer>>;
}

@injectable()
export class TransactionService implements ITransactionService {
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.FranchiseStaffService) fss: IFranchiseStaffService;
    @inject(TYPES.EligibilityService) eligibilityService: IEligibilityService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.RosterLockService) rls: IRosterLockService;
    @inject(TYPES.TeamService) teamService: ITeamService;
    @inject(TYPES.SalaryCapService) scs: ISalaryCapService;

    private getKey(): string {
        return "transactions";
    }

    private getPlayerkey(player: Player): string {
        return `${this.getKey()}:${player.id}`;
    }

    private getTransactionKey(player: Player, id: number, type: Transaction): string {
        return `${this.getPlayerkey(player)}:${id}:${type}`;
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

    private async getOfferById(player: Player, id: number): Promise<ITransactionOffer | undefined> {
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



    async verifyTransaction(offer: ITransactionOffer, player: Player, team: Team, date?: Date): Promise<Array<string> | undefined> {
        const promises: Array<Promise<string | undefined>> = [];
        switch (offer.type) {
            case "LO":
                break;
            
            case "APPOINT":
                promises.push(this.verifications.isFaOrSameTeam(team, player));
                promises.push(this.verifications.isNotRosterLock());
                promises.push(this.verifications.isOnlyOfferFromTeam(team, player));
                if (offer.position) {
                    promises.push(this.verifications.isUnderPositionSize(team, offer.position));
                }
                break;
            
            case "CLAIM":
                promises.push(this.verifications.isEligible(player));
                promises.push(this.verifications.isOnWaivers(player));
                promises.push(this.verifications.isUnderSalary(team, player));
                promises.push(this.verifications.isUnderRosterSize(team, player));
                break;
            
            case "OFFER":
                promises.push(this.verifications.isEligible(player));
                promises.push(this.verifications.isUnderSalary(team, player));
                promises.push(this.verifications.isFaOrSameTeam(team, player));
                promises.push(this.verifications.isNotRosterLock());
                promises.push(this.verifications.isUnderRosterSize(team, player));
                promises.push(this.verifications.isOnlyOfferFromTeam(team, player));
                break;
                
            case "SIGN": {
                promises.push(this.verifications.isEligible(player));
                promises.push(this.verifications.isUnderSalary(team, player));
                promises.push(this.verifications.isFaOrSameTeam(team, player));
                promises.push(this.verifications.isNotRosterLock());
                promises.push(this.verifications.isUnderRosterSize(team, player));
                if (date) {
                    promises.push(this.verifications.isBeforeTimeout(player, date));
                }
                break;
            }
        }

        const errors = (await Promise.all(promises)).filter(e => e);
        if (errors.length) {
            return errors as Array<string>;
        }
    }

    async releasePlayer(player: Player, to: ReleaseDestination = "Waivers"): Promise<void> {        
        const playerInput = new PlayerInput();

        let destination;
        if (typeof to === "string") {
            destination = to;
        }
        if (to instanceof Team) {
            destination = to.name;
        }
        if (to === false) {
            destination = player.team.name;
        }

        playerInput.team = destination;
        playerInput.role = Role.NONE;

        await this.playerService.updatePlayer(playerInput,player.id);
    }

    async signPlayer(player: Player, team: Team, role: Role = Role.NONE): Promise<void> {        
        const playerInput = new PlayerInput();
        playerInput.team = team.name;
        playerInput.role = role;

        await this.playerService.updatePlayer(playerInput, player.id);
    }

    async getOfferByTeam(player: Player, team: Team): Promise<ITransactionOffer | undefined> {
        const offers = await this.getAllOffersByPlayer(player);
        return offers.filter(e => e.team === team.name)[0];
    }

    async makeOffer(offerer: Player, signee: Player, team: Team, type: Transaction = "OFFER", position?: FranchiseStaff): Promise<ITransactionOffer> {
        const offer: ITransactionOffer = {
            id: await this.getNewTransactionId(),
            type: type,
            team: team.name,
            signee: signee.id,
            offerer: offerer.id,
            position: position,
            timestamp: new Date().getTime()
        };

        const errors = await this.verifyTransaction(offer, signee, team);
        if (errors) {
            offer.deniedReason = errors;
            return offer;
        }
        else {
            await this.setOffer(this.getTransactionKey(signee, offer.id, type), offer);
            return offer;
        }
    }

    async acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.getOfferById(player, id);
        if (offer) {
            await this.clearOffer(player, offer.id);

            const newTeam = await this.teamService.getTeamByName(offer.team, ["players", "franchiseManager"]);
            const errors = await this.verifyTransaction(offer, player, newTeam, new Date(offer.timestamp));
            if (errors) {
                offer.deniedReason = errors;
                return offer;
            }
            else {
                if(newTeam.name !== player.team.name) {
                    // Player is moving to a new franchise, remove them from staff
                    await this.fss.removePlayerFromFranchiseStaff(player, player.team);
                }
                if (offer.position) {
                    if(newTeam.name !== player.team.name) {
                        await this.signPlayer(player, newTeam);
                    }
                    await this.fss.assignFranchiseStaff(newTeam, player, offer.position);
                }
                else {
                    await this.signPlayer(player, newTeam, await this.discernRole(newTeam, player));
                }
                return offer;
            }
        } else {
            throw new Error("Offer not found!");
        }
    }

    async clearOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.getOfferById(player, id);
        if (offer) {
            try {
                await this.ls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Deleted");
                await this.redis.del(this.getTransactionKey(player, id, offer.type));
                return offer;
            }
            catch (e) {
                await this.ls.reportException(e, "Error while trying to clear transaction offer");
            }
        }
    }

    async getAllOffersByPlayer(player: Player, type?: Transaction): Promise<Array<ITransactionOffer>> {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: `${this.getPlayerkey(player)}:*${type ? `:${type}` : ""}`});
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

    async discernRole(team: Team, player: Player): Promise<Role> {
        const players = await this.teamService.getPlayers(team, player.league);
        switch (true) {
            case !players.find(e => e.role === Role.PlayerA):
                return Role.PlayerA;

            case !players.find(e => e.role === Role.PlayerB):
                return Role.PlayerB;

            case !players.find(e => e.role === Role.PlayerC):
                return Role.PlayerC;

            case !players.find(e => e.role === Role.PlayerD):
                return Role.PlayerD;

            case !players.find(e => e.role === Role.PlayerE):
                return Role.PlayerE;

            case !players.find(e => e.role === Role.PlayerF):
                return Role.PlayerF;

            case !players.find(e => e.role === Role.PlayerG):
                return Role.PlayerG;

            case !players.find(e => e.role === Role.PlayerH):
                return Role.PlayerH;

            default:
                return Role.NONE;
        }
    }

    verifications = {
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

        isUnderSalary: async (team: Team, player: Player): Promise<string | undefined> => {
            // Check to see if the team's cap hit is over the cap after the signing, 
            // and if yes, check to see if the player increased the cap hit.
            const salaryCap = await this.scs.getSalaryCapByLeague(player.league);
            const capHit = await this.scs.getCapHit(team, player.league);
            const newCapHit = await this.scs.getNewCapHit(team, player);
            if (newCapHit > salaryCap &&
                newCapHit > capHit) {
                const overBy = newCapHit - capHit;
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
                    if ((await this.fss.getCaptains(team)).length >= 5) {
                        return `Teams can only have five ${positionToString(position)}s.`;
                    }
                    break;
                
                case FranchiseStaff.PR_SUPPORT:
                    if ((await this.fss.getFranchiseStaffMap(team))[position]) {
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
        }
    };
}

export interface ITransactionOffer {
    id: number;
    type: Transaction;
    team: string;
    signee: number;
    offerer: number;
    timestamp: number;

    position?: FranchiseStaff;
    deniedReason?: Array<string>
}
