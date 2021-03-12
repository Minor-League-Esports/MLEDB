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

export type Transaction = "LO" | "RELEASE" | "SIGN";

export type ReleaseDestination = "FA" | "RFA" | "Waivers";

export interface ITransactionService {
    checkDestination(type: Transaction, player: Player, team?: Team): Promise<Array<string>>;

    signPlayer(player: Player, team: Team, role: Role): Promise<Team>;

    releasePlayer(player: Player, type?: ReleaseDestination): Promise<Team>;

    makeOffer(team: Team, player: Player): Promise<ITransactionOffer>;

    acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    rejectOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    rejectAllOffers(player: Player): Promise<void>;
}

@injectable()
export class TransactionService implements ITransactionService {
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

    private getOfferKey(player: Player, id: string | number): string {
        return `${this.getPlayerkey(player)}:${id}`;
    }

    private async getNewTransactionId(): Promise<number> {
        const current = await this.redis.get(`${this.getKey()}:count`) ?? 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}:count`, next);
        return next;
    }

    private async setOffer(key: string, value: ITransactionOffer): Promise<void> {
        await this.redis.set(key, JSON.stringify(value));
    }

    private async getOffer(player: Player, id: string | number): Promise<ITransactionOffer | undefined> {
        const offer = await this.redis.get(this.getOfferKey(player, id));
        return offer
            ? JSON.parse(offer) as ITransactionOffer
            : undefined;
    }



    async checkDestination(type: Transaction, player: Player, team?: Team): Promise<Array<string>> {
        const reasons: Array<string> = [];
        switch (type) {
            case "LO":
                break;
            
            case "RELEASE": {
                const special_teams = [
                    "FA",
                    "RFA",
                    "Waivers"
                ];
                if (special_teams.includes(player.team.name)) {
                    reasons.push("Player must not be FA, RFA, or on Waivers");
                }
                break;
            }
                
            case "SIGN": {
                if (!team) {
                    break;
                }

                if (!await this.eligibilityService.isEligible(player)) {
                    reasons.push(`${player.name} is not eligible`);
                }

                // Must be FA to be signed
                if (player.team.name !== "FA") {
                    reasons.push(`${player.name} must be a free agent in order to be signed`);
                }

                // Must have cap space
                const extraSalary = await this.teamService.getExtraSalaryCap(team, player.league);
                if (extraSalary < player.salary) {
                    reasons.push(`${player.name} is ${player.salary - extraSalary} salary too expensive to be signed by ${team.name}`);
                }
                break;
            }
        }
        return reasons;
    }

    async releasePlayer(player: Player, to: ReleaseDestination = "Waivers"): Promise<Team> {        
        const playerInput = new PlayerInput();
        const team = player.team;

        playerInput.team = to;
        playerInput.role = Role.NONE;

        await this.playerService.updatePlayer(playerInput,player.id);
        await team.players.loadItems();

        return team;
    }

    async signPlayer(player: Player, team: Team, role: Role): Promise<Team> {        
        const playerInput = new PlayerInput();
        playerInput.team = team.name;
        playerInput.role = role;

        await this.playerService.updatePlayer(playerInput, player.id);
        await team.players.loadItems();

        return player.team;
    }

    async getOffers(player: Player): Promise<Array<ITransactionOffer>> {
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

    async makeOffer(team: Team, player: Player): Promise<ITransactionOffer> {
        const offer: ITransactionOffer = {
            id: await this.getNewTransactionId(),
            team: team.name,
            player: player.id,
            date: new Date().toUTCString()
        };

        const errors = (await this.checkDestination("SIGN", player, team));
        if (errors) {
            offer.deniedReason = errors;
            return offer;
        }
        else {
            // save offer to redis
            await this.setOffer(this.getOfferKey(player, offer.id), offer);
            return offer;
        }
    }

    // TODO: Need to verify age of offer before finalization
    async acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.getOffer(player, id);
        if (offer) {
            const team = await this.teamService.getTeamByName(offer.team);
            const errors = await this.checkDestination("SIGN", player, team);
            if (errors.length) {
                offer.deniedReason = errors;
                return offer;
            }
            else {
                // TODO: Need to write a "discern siging role" function
                await this.signPlayer(player, team, Role.PlayerH);
                await this.rejectAllOffers(player);
                return offer;
            }
        }
    }

    async rejectOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.getOffer(player, id);
        if (offer) {
            await this.redis.del(this.getOfferKey(player, id));
            return offer;
        }
    }

    async rejectAllOffers(player: Player): Promise<void> {
        const offers = await this.getOffers(player);
        for (const offer of offers) {
            await this.redis.del(this.getOfferKey(player, offer.id));
        }
    }
}

export interface ITransactionOffer {
    id: number;
    team: string;
    player: number;
    date: string;
    deniedReason?: Array<string>
}
