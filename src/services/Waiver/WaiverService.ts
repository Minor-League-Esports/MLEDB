import {injectable, inject} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Player} from "../../models/db/Player/Player.type";
import {Team} from "../../models/db/Team/Team.type";
import {TYPES} from "../types";
import {Redis} from "ioredis";

export interface IWaiverService {
    getClaims(filter?: ClaimFilter): Promise<Array<IClaim>>;

    createClaim(submitter: Player, team: Team, player: Player, priority?: number): Promise<IClaim>;

    deleteClaim(claim: IClaim): Promise<boolean>;

    saveClaim(claim: IClaim): Promise<boolean>;
}

@injectable()
export class WaiverService implements IWaiverService {
    @inject(TYPES.Redis) redis: Redis;

    async getClaims(filter?: ClaimFilter): Promise<IClaim[]> {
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
                switch (true) {
                    case filter instanceof Player:
                        claims.filter(e => e.player === (filter as Player).id);
                        break;
                    
                    case filter instanceof Team:
                        claims.filter(e => e.team === (filter as Team).name);
                        break;
                    
                    case typeof filter === "string":
                        claims.filter(e => e.league === (filter as League));
                        break;
                    
                    default:
                        resolve(claims);
                        break;
                }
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
