"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionService = void 0;
const inversify_1 = require("inversify");
const Role_1 = require("../../models/db/Enums/Role");
const types_1 = require("../types");
const FranchiseStaff_1 = require("../../models/db/Enums/FranchiseStaff");
let TransactionService = class TransactionService {
    constructor() {
        this.verifications = {
            isFa: async (player) => {
                if (player.team.name !== "FA") {
                    return `${player.name} must be a Free Agent.`;
                }
            },
            isEligible: async (player) => {
                if (!await this.eligibilityService.isEligible(player)) {
                    return `${player.name} is not eligible.`;
                }
            },
            isSameTeam: async (player1, player2) => {
                if (player1.team.name !== player2.team.name) {
                    return `${player2.name} is not on ${player1.name}'s team.`;
                }
            },
            isVacantSlot: async (team, league, role) => {
                const players = await this.teamService.getPlayers(team, league);
                if (players.find(e => e.role === role)) {
                    return `${role} is occupied by another player.`;
                }
            },
            isUnderSalary: async (team, player) => {
                // Check to see if the team's cap hit is over the cap after the signing, 
                // and if yes, check to see if the player increased the cap hit.
                const salaryCap = await this.scs.getSalaryCapByLeague(player.league);
                const newCapHit = await this.scs.getNewCapHit(team, player);
                if (newCapHit > salaryCap) {
                    const overBy = newCapHit - salaryCap;
                    return `${player.name} is ${overBy.toFixed(1)} salary too expensive for the ${team.name}.`;
                }
            },
            isOnWaivers: async (player) => {
                if (player.team.name !== "Waivers") {
                    return `${player.name} is not on Waivers.`;
                }
            },
            isFaOrSameTeam: async (team, player) => {
                if (player.team.name !== "FA" && player.team.name !== team.name) {
                    return `${player.name} must be on your team or a Free Agent.`;
                }
            },
            isNotRosterLock: async () => {
                if (await this.rls.isRosterLocked()) {
                    return "Rosters are currently locked.";
                }
            },
            isBeforeTimeout: async (player, offerDate) => {
                const now = new Date();
                offerDate.setDate(offerDate.getDate() + 1);
                if (now.getTime() > offerDate.getTime()) {
                    return `${player.name}'s transaction was processed longer than 24 hours later.`;
                }
            },
            isUnderRosterSize: async (team, player) => {
                const role = await this.discernRole(team, player);
                if (role === Role_1.Role.NONE) {
                    return `The ${team.name} have no vacant slots for ${player.name}.`;
                }
            },
            isUnderPositionSize: async (team, position) => {
                switch (position) {
                    case FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER:
                        if (team.franchiseManager) {
                            return `Teams can only have one ${(0, FranchiseStaff_1.positionToString)(position)}.`;
                        }
                        break;
                    case FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER:
                        if (team.generalManager) {
                            return `Teams can only have one ${(0, FranchiseStaff_1.positionToString)(position)}.`;
                        }
                        break;
                    case FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                        if ((await this.fss.getAssitantGeneralManagers(team)).length >= 2) {
                            return `Teams can only have two ${(0, FranchiseStaff_1.positionToString)(position)}s.`;
                        }
                        break;
                    case FranchiseStaff_1.FranchiseStaff.CAPTAIN:
                        if ((await this.fss.getCaptains(team)).length >= 4) {
                            return `Teams can only have four ${(0, FranchiseStaff_1.positionToString)(position)}s.`;
                        }
                        break;
                    case FranchiseStaff_1.FranchiseStaff.PR_SUPPORT:
                        if (team.prSupport) {
                            return `Teams can only have one ${(0, FranchiseStaff_1.positionToString)(position)}.`;
                        }
                        break;
                    default:
                        return `${(0, FranchiseStaff_1.positionToString)(position)} is not a valid position to offer.`;
                }
            },
            isOnlyOfferFromTeam: async (team, player) => {
                const offers = await this.getAllOffersByPlayer(player);
                return offers.filter(e => e.team === team.name).length
                    ? `${player.name} already has an open offer from the ${team.name}.`
                    : undefined;
            },
            isAllowedToAppointPosition: async (author, position, team) => {
                const authorPosition = await this.fss.getHighestStaffPosition(team, author);
                // if this isn't yourself, then you need to be able to affect the player's position
                if (!(await this.fss.canPositionAffectPosition(authorPosition, position))) {
                    return `${author.name} cannot create transactions for the ${(0, FranchiseStaff_1.positionToString)(position)} position.`;
                }
            },
            isAllowedToDismissPosition: async (author, dismissee, team) => {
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
                    return `${author.name} cannot create transactions for players in the ${(0, FranchiseStaff_1.positionToString)(dismisseePosition)} position.`;
                }
            },
            isLegalCombinationOfPositions: async (team, player, position) => {
                const highestPosition = await this.fss.getHighestStaffPosition(team, player);
                if (!this.fss.positionCanAlsoHold[highestPosition].includes(position)) {
                    return `A player cannot be ${(0, FranchiseStaff_1.positionToString)(highestPosition)} and then assume a ${(0, FranchiseStaff_1.positionToString)(position)} role.`;
                }
            }
        };
    }
    async getOfferById(player, id) {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({ match: `${this.getPlayerkey(player)}:${id}*` });
            const offers = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer);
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
    async getOfferByTeam(player, team) {
        const offers = await this.getAllOffersByPlayer(player);
        return offers.filter(e => e.team === team.name)[0];
    }
    async makeOffer(offerer, signee, team, position) {
        const offer = {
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
    async acceptOffer(player, offer) {
        await this.clearOffer(player, offer.id);
        const newTeam = await this.teamService.getTeamByName(offer.team, ["players", "franchiseManager"]);
        offer.position
            ? await this.appointPlayer(player, newTeam, offer.position)
            : await this.signPlayer(player, newTeam, await this.discernRole(newTeam, player));
    }
    async clearOffer(player, id) {
        const offer = await this.getOfferById(player, id);
        if (offer) {
            try {
                await this.ls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Deleted");
                await this.redis.del(this.getTransactionKey(player, id));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Error while trying to clear transaction offer");
            }
        }
    }
    async getAllOffers() {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({ match: `${this.getKey()}:*` });
            const offers = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer);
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
    async clearAllOffers() {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({ match: `${this.getKey()}:*` });
            const offers = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        await this.redis.del(key);
                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer);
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
    async getAllOffersByPlayer(player) {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({ match: `${this.getPlayerkey(player)}:*` });
            const offers = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedOffer = await this.redis.get(key);
                        if (serializedOffer) {
                            const offer = JSON.parse(serializedOffer);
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
    async clearAllOffersByPlayer(player) {
        const offers = await this.getAllOffersByPlayer(player);
        for (const offer of offers) {
            await this.clearOffer(player, offer.id);
        }
        return offers;
    }
    async discernRole(team, player) {
        const players = await this.teamService.getPlayers(team, player.league);
        const maxRosterSize = await this.leagueService.getMaxRosterSize(player.league);
        switch (true) {
            case !players.find(e => e.role === Role_1.Role.PlayerA):
                return maxRosterSize < 1 ? Role_1.Role.NONE : Role_1.Role.PlayerA;
            case !players.find(e => e.role === Role_1.Role.PlayerB):
                return maxRosterSize < 2 ? Role_1.Role.NONE : Role_1.Role.PlayerB;
            case !players.find(e => e.role === Role_1.Role.PlayerC):
                return maxRosterSize < 3 ? Role_1.Role.NONE : Role_1.Role.PlayerC;
            case !players.find(e => e.role === Role_1.Role.PlayerD):
                return maxRosterSize < 4 ? Role_1.Role.NONE : Role_1.Role.PlayerD;
            case !players.find(e => e.role === Role_1.Role.PlayerE):
                return maxRosterSize < 5 ? Role_1.Role.NONE : Role_1.Role.PlayerE;
            case !players.find(e => e.role === Role_1.Role.PlayerF):
                return maxRosterSize < 6 ? Role_1.Role.NONE : Role_1.Role.PlayerF;
            case !players.find(e => e.role === Role_1.Role.PlayerG):
                return maxRosterSize < 7 ? Role_1.Role.NONE : Role_1.Role.PlayerG;
            case !players.find(e => e.role === Role_1.Role.PlayerH):
                return maxRosterSize < 8 ? Role_1.Role.NONE : Role_1.Role.PlayerH;
            default:
                return Role_1.Role.NONE;
        }
    }
    async signPlayer(player, team, role = Role_1.Role.NONE) {
        await this.playerService.updatePlayer({ team: team.name, role: role }, player.id);
    }
    async releasePlayer(player, to = "Waivers") {
        if (to === false) {
            await this.playerService.updatePlayer({ role: Role_1.Role.NONE }, player.id);
        }
        else {
            await this.playerService.updatePlayer({ team: to, role: Role_1.Role.NONE }, player.id);
        }
    }
    async appointPlayer(player, team, position) {
        if (player.team.name !== team.name) {
            await this.signPlayer(player, team);
        }
        await this.fss.assignFranchiseStaff(player.team, player, position);
    }
    async dismissPlayer(player, position) {
        const fsm = await this.fss.getPositionsByPlayer(player.team, player);
        if (fsm.find(e => e === position)) {
            await this.fss.unassignFranchiseStaff(player.team, position, player);
        }
    }
    async verifySignPlayer(player, team, role) {
        const promises = [];
        promises.push(this.verifications.isEligible(player));
        promises.push(this.verifications.isUnderSalary(team, player));
        promises.push(this.verifications.isFaOrSameTeam(team, player));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isUnderRosterSize(team, player));
        promises.push(this.verifications.isOnlyOfferFromTeam(team, player));
        if (role) {
            promises.push(this.verifications.isVacantSlot(team, player.league, role));
        }
        const errors = (await Promise.all(promises)).filter(e => e);
        return errors;
    }
    async verifyReleasePlayer(author, releasee, team) {
        const promises = [];
        promises.push(this.verifications.isSameTeam(author, releasee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isAllowedToDismissPosition(author, releasee, team));
        const errors = (await Promise.all(promises)).filter(e => e);
        return errors;
    }
    async verifyAcceptOffer(player, team, date) {
        const promises = [];
        promises.push(this.verifications.isEligible(player));
        promises.push(this.verifications.isUnderSalary(team, player));
        promises.push(this.verifications.isFaOrSameTeam(team, player));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isUnderRosterSize(team, player));
        promises.push(this.verifications.isBeforeTimeout(player, date));
        const errors = (await Promise.all(promises)).filter(e => e);
        return errors;
    }
    async verifyAppointPlayer(author, appointee, team, position) {
        const promises = [];
        promises.push(this.verifications.isFaOrSameTeam(team, appointee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isOnlyOfferFromTeam(team, appointee));
        promises.push(this.verifications.isUnderPositionSize(team, position));
        promises.push(this.verifications.isAllowedToAppointPosition(author, position, team));
        promises.push(this.verifications.isLegalCombinationOfPositions(team, appointee, position));
        const errors = (await Promise.all(promises)).filter(e => e);
        return errors;
    }
    async verifyDismissPlayer(author, dismissee, team) {
        const promises = [];
        promises.push(this.verifications.isSameTeam(author, dismissee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isAllowedToDismissPosition(author, dismissee, team));
        const errors = (await Promise.all(promises)).filter(e => e);
        return errors;
    }
    async verifyClaimPlayer(claimee, team) {
        const promises = [];
        promises.push(this.verifications.isEligible(claimee));
        promises.push(this.verifications.isOnWaivers(claimee));
        promises.push(this.verifications.isUnderSalary(team, claimee));
        promises.push(this.verifications.isNotRosterLock());
        promises.push(this.verifications.isUnderRosterSize(team, claimee));
        const errors = (await Promise.all(promises)).filter(e => e);
        return errors;
    }
    /////////////////////////////////////////////
    getKey() {
        return "transactions";
    }
    getPlayerkey(player) {
        return `${this.getKey()}:${player.id}`;
    }
    getTransactionKey(player, id) {
        return `${this.getPlayerkey(player)}:${id}`;
    }
    async getNewTransactionId() {
        var _a;
        const current = (_a = await this.redis.get(`${this.getKey()}_id`)) !== null && _a !== void 0 ? _a : 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}_id`, next);
        return next;
    }
    async setOffer(key, offer) {
        await this.ls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Saved");
        await this.redis.set(key, JSON.stringify(offer));
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], TransactionService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LeagueService),
    __metadata("design:type", Object)
], TransactionService.prototype, "leagueService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.FranchiseStaffService),
    __metadata("design:type", Object)
], TransactionService.prototype, "fss", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], TransactionService.prototype, "eligibilityService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], TransactionService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], TransactionService.prototype, "redis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.RosterLockService),
    __metadata("design:type", Object)
], TransactionService.prototype, "rls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], TransactionService.prototype, "teamService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SalaryCapService),
    __metadata("design:type", Object)
], TransactionService.prototype, "scs", void 0);
TransactionService = __decorate([
    (0, inversify_1.injectable)()
], TransactionService);
exports.TransactionService = TransactionService;
