import {injectable, inject} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Player} from "../../models/db/Player/Player.type";
import {Team} from "../../models/db/Team/Team.type";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {IPlayerService} from "../Player/PlayerService";

export interface IWaiverService {
    getAllClaims(): Promise<Array<IClaim>>;

    createClaim(submitter: Player, team: Team, player: Player, priority?: number): Promise<IClaim>;

    deleteClaim(claim: IClaim): Promise<boolean>;

    saveClaim(claim: IClaim): Promise<boolean>;

    isClaimable(player: Player): Promise<boolean>;

    getClaimsString(claims: Array<IClaim>): Promise<string>;
}

@injectable()
export class WaiverService implements IWaiverService {
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.PlayerService) ps: IPlayerService;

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

    async createClaim(submitter: Player, team: Team, player: Player, priority?: number): Promise<IClaim> {
        return {
            team: team.name,
            player: player.id,
            league: player.league,
            priority: priority ?? 0,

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

    async getClaimsString(claims: Array<IClaim>): Promise<string> {
        return (await Promise.all(claims.map(async e => {
            const p = await this.ps.getPlayerById(e.player);
            return `\`(${p.salary.toFixed(1).padStart(4, "0")})\` <@${p.discordId}>`;
        }))).join("\n");
    }

    async isClaimable(player: Player): Promise<boolean> {
        return player.team.name === "Waivers";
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
}

export type ClaimFilter = Player | Team | League;

export interface IClaim {
    team: string;
    player: number;
    league: League;
    priority: number;

    id: number;
    submitter: number;
    timestamp: number;
}
