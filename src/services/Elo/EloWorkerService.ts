import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {League} from "../../models/db/Enums/League";
import {Unicode} from "../../models/db/Enums/Unicode";
import {Client} from "@typeit/discord";
import {ILeagueService} from "../League/LeagueService";
import {IDiscordEmbedService} from "../DiscordEmbedService/DiscordEmbedService";
import {MikroORM} from "@mikro-orm/core";
import {IEloService} from "./EloService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {IPlayerService} from "../Player/PlayerService";
import {IEloDbService} from "./EloDbService";
import {Player} from "../../models/db/Player/Player.type";
import {BotPrefixes} from "../../models/db/Enums/BotPrefixes";
import {Redis} from "ioredis";
import {IEligibilityService} from "../Eligibility/EligibilityService";
import {ISeasonService} from "../Season/SeasonService";
import {Season} from "../../models/db/Season/Season.type";

export interface IEloWorkerService {
    processAllRankouts(playerEloTuples: [number,number][]): Promise<number[]>

    processSalaryUpdates(playerIds: [number,number][]): Promise<Player[]>

    preventPlayerRankout(playerId: string | number): Promise<string[]>;

    markPlayerRankdownNotice(playerId: string | number): Promise<void>;

    checkPlayerRankdownNotice(playerId: string | number): Promise<boolean>;

    clearPlayerRankdownNotice(playerId: string | number): Promise<void>;
}

@injectable()
export class EloWorkerService implements IEloWorkerService {
    @inject(TYPES.DiscordClient) client: Client;
    @inject(TYPES.LeagueService) leagueService: ILeagueService;
    @inject(TYPES.DiscordEmbedService) discordEmbedService: IDiscordEmbedService;
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.EloService) eloService: IEloService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.EloDbService) eloDbService: IEloDbService;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.EligibilityService) eligibilityService: IEligibilityService;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;

    rankdownStopKey = "StopRankdowns"

    async processAllRankouts(playerEloTuples: [number,number][]): Promise<number[]> {
        const brokenPlayers = [];
        const rankoutPlayers = [];

        const logChannel = await this.dls.getLogChannel();
        const interval = Math.floor(playerEloTuples.length / 15);
        let i = 0;

        const progressBar = () => {
            const full = i > 2
                ? Array(Math.abs(Math.floor((i - 1) / interval))).join("=")
                : "";
            console.log(full);
            const empty = (playerEloTuples.length - i) > 2
                ? Array(Math.abs(Math.ceil((playerEloTuples.length - i) / interval))).join(" ")
                : "";
            console.log(empty);
            return `\`[${full}${empty}]\``;
        };
        const message = await logChannel.send(progressBar());
        const noRankoutList = await this.getCurrentNoRankdownList();
        this.dls.log("Ignoring players: " + JSON.stringify(noRankoutList, null, 2));
        for (const [playerId, playerElo] of playerEloTuples) {
            if (noRankoutList.includes(playerId.toString())) {
                this.dls.log(`Skipping rankout for ${playerId} due to LO intervention.`);
                continue;
            }
            if (i++ % interval === 0) {
                await message.edit(progressBar());
            }
            try {
                const player = await this.playerService.getPlayerById(playerId);

                try {
                    if (playerElo >= 1700) {
                        if (player.league === League.PREMIER) {
                            await this.dls.log(`${player.name} is performing *exceptionally* well in Premier, and probably needs to go find an org to play for`, `${Unicode.HANDS_MUSCLE} RLCS TIME ${Unicode.HANDS_MUSCLE}`);
                            continue;
                        }
                        await this.eloService.processRankOut(player.id, this.leagueService.getLeagueUp(player.league), true);
                        rankoutPlayers.push(player.id);
                    } else if (playerElo < 1300) {
                        if (player.league === League.FOUNDATION) {
                            await this.dls.log(`${player.name} is performing pooly in Foundation, and probably needs a coach to help them out`, `${Unicode.ELEVATOR} HELP NEEDED ${Unicode.ELEVATOR}`);
                            continue;
                        }
                        try {
                            const user = await this.client.users.fetch(player.discordId);
                            const embed = await this.discordEmbedService.getGenericEmbed("Rank Down Available", `You are eligible to rank down.\nRanking down may cause you to be ineligible for playoffs.\nIf you would like to rank down, please run \`${BotPrefixes.EMILIO}rankdown\`. This will remain available for 24 hours, after which you will be unable to rank down unless notified again.`, this.leagueService.getLeagueDown(player.league));
                            await user.send(embed);
                            await this.markPlayerRankdownNotice(playerId);
                        } catch (e) {
                            console.warn(e.message, `Error notifying player ${playerId} of rank down eligibility`);
                        }
                    }
                } catch (e) {
                    console.warn(e, `Error changing league or initializing elo for ${playerId}`);
                }
            } catch (e) {
                console.warn(e, `Error processing checking elo for ${playerId}`);
                brokenPlayers.push(playerId);
            }
        }
        if (brokenPlayers.length) {
            await this.dls.warn(`I encountered errors with the following players:\n${JSON.stringify(brokenPlayers)}`);
        }
        if (rankoutPlayers.length) {
            await this.dls.log(`I ranked out the following players:\n${JSON.stringify(rankoutPlayers)}`);
        }
        await this.dls.log(Unicode.HANDS_HANDSHAKE, "Finished Rankouts");
        await this.setCurrentNoRankdownList([]);
        return rankoutPlayers;
    }

    async processSalaryUpdates(playerTuples: [number,number][]): Promise<Player[]> {
        const output = [];
        for (const [playerId,playerElo] of playerTuples) {
            const player = await this.playerService.getPlayerById(playerId, false);
            let newSalary = this.eloService.getSalaryByEloAndLeague(playerElo, player.league);
            //checking if player is not elligible and is on a team and season has not started yet, if true adding +1 salary penalty
            // const now = new Date()
            // if (!this.eligibilityService.isEligible(player) && player.team.division.name !== "Meta"){
            //     const upcommingSeason: Season | undefined = await this.seasonService.getUpcommingSeason();
            //     if (upcommingSeason){
            //         //subtract the unix time of current time from season start data then convert difference to days and check if result is less than or equal to one week
            //         if (now.getTime() <= upcommingSeason.startDate.getTime() && ((upcommingSeason.startDate.getTime() - now.getTime())/(1000*60*60*24) <= 7)){
            //             newSalary++;
            //         }
            //     }
            // }
            if (player.salary !== newSalary) {
                await this.dls.log(`${player.id} | ${playerId} | Changing ${player.name}'s salary of ${player.salary} to be ${newSalary}`, "Salary Update");
                player.salary = newSalary;
                output.push(player);
            }
        }
        return output;
    }

    async getCurrentNoRankdownList(): Promise<string[]> {
        const raw = await this.redis.get(this.rankdownStopKey);
        if (!raw) {
            return [];
        } else {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
            else {
                throw new Error(`Unexpected value found in redis at key ${this.rankdownStopKey}`);
            }
        }
    }

    async setCurrentNoRankdownList(newVals: string[]): Promise<boolean> {
        await this.redis.set(this.rankdownStopKey, JSON.stringify(newVals));
        return true;
    }

    async preventPlayerRankout(playerId: string | number): Promise<string[]> {
        const rankdownList = await this.getCurrentNoRankdownList();
        if (!rankdownList.includes(playerId.toString())) {
            rankdownList.push(playerId.toString());
            await this.setCurrentNoRankdownList(rankdownList);
        }
        return rankdownList;
    }

    async markPlayerRankdownNotice(playerId: string | number): Promise<void> {
        await this.redis.set(`rankdown:${playerId}`, "true", "ex", 86400);
    }
    async checkPlayerRankdownNotice(playerId: string | number): Promise<boolean> {
        return await this.redis.exists(`rankdown:${playerId}`) === 1;
    }
    async clearPlayerRankdownNotice(playerId: string | number): Promise<void> {
        await this.redis.del(`rankdown:${playerId}`);
    }
}
