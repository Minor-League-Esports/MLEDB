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

export type Transaction = "LO" | "RELEASE" | "SIGN";

export type ReleaseDestination = "FA" | "RFA" | "Waivers";

export interface ITransactionService {
    checkDestination(type: Transaction, player: Player, team?: Team): Promise<Array<string> | undefined>;

    signPlayer(player: Player, team: Team, role: Role): Promise<Team>;

    releasePlayer(player: Player, type?: ReleaseDestination): Promise<Team>;

    makeOffer(offerer: Player, signee: Player, team: Team): Promise<ITransactionOffer>;

    acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    clearOffer(player: Player, id: number): Promise<ITransactionOffer | undefined>;

    getAllOffers(player: Player): Promise<Array<ITransactionOffer>>;

    clearAllOffers(player: Player): Promise<Array<ITransactionOffer>>;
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
        const current = await this.redis.get(`${this.getKey()}:count`) ?? 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}:count`, next);
        return next;
    }

    private async setOffer(key: string, offer: ITransactionOffer): Promise<void> {
        await this.dls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Saved");
        await this.redis.set(key, JSON.stringify(offer));
    }

    private async getOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.redis.get(this.getOfferKey(player, id));
        if (offer) {
            return JSON.parse(offer) as ITransactionOffer;
        }
    }



    async checkDestination(type: Transaction, player: Player, team?: Team): Promise<Array<string> | undefined> {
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
        return reasons.length
            ? reasons
            : undefined;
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

    async makeOffer(offerer: Player, signee: Player, team: Team): Promise<ITransactionOffer> {
        const offer: ITransactionOffer = {
            id: await this.getNewTransactionId(),
            team: team.name,
            offerer: offerer.id,
            signee: signee.id,
            date: new Date().toUTCString()
        };

        const errors = await this.checkDestination("SIGN", signee, team);
        if (errors) {
            offer.deniedReason = errors;
            return offer;
        }
        else {
            // save offer to redis
            await this.setOffer(this.getOfferKey(signee, offer.id), offer);
            return offer;
        }
    }

    // TODO: Need to verify age of offer before finalization
    async acceptOffer(player: Player, id: number): Promise<ITransactionOffer | undefined> {
        const offer = await this.getOffer(player, id);
        if (offer) {
            const team = await this.teamService.getTeamByName(offer.team);
            const errors = await this.checkDestination("SIGN", player, team);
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
        const offer = await this.getOffer(player, id);
        if (offer) {
            await this.dls.debug(JSON.stringify(offer, null, 2), "Transaction Offer Deleted");
            await this.redis.del(this.getOfferKey(player, id));
            return offer;
        }
    }

    async getAllOffers(player: Player): Promise<Array<ITransactionOffer>> {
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

    async clearAllOffers(player: Player): Promise<Array<ITransactionOffer>> {
        const offers = await this.getAllOffers(player);
        for (const offer of offers) {
            await this.clearOffer(player, offer.id);
        }
        return offers;
    }
}

export interface ITransactionOffer {
    id: number;
    team: string;
    offerer: number;
    signee: number;
    date: string;
    deniedReason?: Array<string>
}
