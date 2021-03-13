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
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";

export type Transaction = "LO" | "OFFER" | "SIGN";

export type ReleaseDestination = "FA" | "RFA" | "Waivers";

export interface ITransactionService {
    verifyTransaction(type: Transaction, player: Player, team: Team, date?: Date): Promise<Array<string> | undefined>;

    signPlayer(player: Player, team: Team, role: Role): Promise<void>;

    releasePlayer(player: Player, type?: ReleaseDestination): Promise<void>;

    getOfferByTeam(player: Player, team: Team): Promise<ITransactionOffer | undefined>;

    makeOffer(offerer: Player, signee: Player, team: Team): Promise<ITransactionOffer>;

    acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    clearOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    getAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>>;

    clearAllOffersByPlayer(player: Player): Promise<Array<ITransactionOffer>>;

    getAllOffers(): Promise<Array<ITransactionOffer>>;

    clearAllOffers(): Promise<Array<ITransactionOffer>>;
}

@injectable()
export class TransactionService implements ITransactionService {
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.EligibilityService) eligibilityService: IEligibilityService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.TeamService) teamService: ITeamService;

    private getKey(): string {
        return "transactions";
    }

    private getPlayerkey(player: Player): string {
        return `${this.getKey()}:${player.id}`;
    }

    private getOfferKey(player: Player, id: number): string {
        return `${this.getPlayerkey(player)}:${id}`;
    }

    private async getNewTransactionId(): Promise<number> {
        const current = await this.redis.get(`${this.getKey()}_id`) ?? 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}_id`, next);
        return next;
    }

    private async setOffer(key: string, offer: ITransactionOffer): Promise<void> {
        await this.dls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Saved");
        await this.redis.set(key, JSON.stringify(offer));
    }

    private async getOfferById(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.redis.get(this.getOfferKey(player, id));
        if (offer) {
            return JSON.parse(offer) as ITransactionOffer;
        }
    }



    async verifyTransaction(type: Transaction, player: Player, team: Team, date?: Date): Promise<Array<string> | undefined> {
        const promises: Array<Promise<string | undefined>> = [];
        switch (type) {
            case "LO":
                break;
            
            case "OFFER":
                promises.push(this.verifications.isFa(player));
                promises.push(this.verifications.isEligible(player));
                promises.push(this.verifications.isUnderSalary(team, player));
                promises.push(this.verifications.isOnlyOfferFromTeam(team, player));
                break;
                
            case "SIGN": {
                promises.push(this.verifications.isFa(player));
                promises.push(this.verifications.isEligible(player));
                promises.push(this.verifications.isUnderSalary(team, player));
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
        const team = player.team;

        playerInput.team = to;
        playerInput.role = Role.NONE;

        await this.playerService.updatePlayer(playerInput,player.id);
        await team.players.loadItems();
    }

    async signPlayer(player: Player, team: Team, role: Role): Promise<void> {        
        const playerInput = new PlayerInput();
        playerInput.team = team.name;
        playerInput.role = role;

        await this.playerService.updatePlayer(playerInput, player.id);
        await team.players.loadItems();
    }

    async getOfferByTeam(player: Player, team: Team): Promise<ITransactionOffer | undefined> {
        const offers = await this.getAllOffersByPlayer(player);
        return offers.filter(e => e.team === team.name)[0];
    }

    async makeOffer(offerer: Player, signee: Player, team: Team): Promise<ITransactionOffer> {
        const offer: ITransactionOffer = {
            id: await this.getNewTransactionId(),
            team: team.name,
            offerer: offerer.id,
            signee: signee.id,
            timestamp: new Date().getTime()
        };

        const errors = await this.verifyTransaction("OFFER", signee, team);
        if (errors) {
            offer.deniedReason = errors;
            return offer;
        }
        else {
            await this.setOffer(this.getOfferKey(signee, offer.id), offer);
            return offer;
        }
    }

    async acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.getOfferById(player, id);
        if (offer) {
            const team = await this.teamService.getTeamByName(offer.team, ["players"]);
            const errors = await this.verifyTransaction("SIGN", player, team, new Date(offer.timestamp));
            if (errors) {
                offer.deniedReason = errors;
                return offer;
            }
            else {
                // TODO: Need to write a "discern siging role" function
                await this.signPlayer(player, team, Role.PlayerH);
                await this.clearOffer(player, offer.id);
                return offer;
            }
        }
    }

    async clearOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.getOfferById(player, id);
        if (offer) {
            try {
                await this.dls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Deleted");
                await this.redis.del(this.getOfferKey(player, id));
                return offer;
            }
            catch (e) {
                await this.dls.reportException(e, "Error while trying to clear transaction offer");
            }
        }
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

    verifications = {
        isFa: async (player: Player): Promise<string | undefined> => {
            if (player.team.name !== "FA") {
                return `${player.name} must be a free agent in order to be signed`;
            }
        },

        isEligible: async (player: Player): Promise<string | undefined> => {
            if (!await this.eligibilityService.isEligible(player)) {
                return `${player.name} is not eligible`;
            }
        },

        isUnderSalary: async (team: Team, player: Player): Promise<string | undefined> => {
            // Must have cap space
            const extraSalary = await this.teamService.getExtraSalaryCap(team, player.league);
            if (extraSalary < player.salary) {
                return `${player.name} is ${player.salary - extraSalary} salary too expensive to be signed by ${team.name}`;
            }
        },

        isBeforeTimeout: async (player: Player, offerDate: Date): Promise<string | undefined> => {
            const now = new Date();
            offerDate.setDate(offerDate.getDate() + 1);
            if (now.getTime() > offerDate.getTime()) {
                return `${player.name}'s transaction was processed longer than 24 hours later.`;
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
    team: string;
    signee: number;
    offerer: number;
    timestamp: number;
    deniedReason?: Array<string>
}
