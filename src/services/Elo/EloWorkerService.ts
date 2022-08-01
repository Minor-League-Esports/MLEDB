import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {League} from "../../models/db/Enums/League";
import {Unicode} from "../../models/db/Enums/Unicode";
import {Client} from "@typeit/discord";
import {ILeagueService} from "../League/LeagueService";
import {IDiscordEmbedService} from "../DiscordEmbedService/DiscordEmbedService";
import {MikroORM} from "@mikro-orm/core";
import {IEloService} from "./EloService";
import {ILogService} from "../Log/LogService";
import {IPlayerService} from "../Player/PlayerService";
import {IEloDbService} from "./EloDbService";
import {Player} from "../../models/db/Player/Player.type";
import {BotPrefixes} from "../../models/db/Enums/BotPrefixes";
import {Redis} from "ioredis";
import {IEligibilityService} from "../Eligibility/EligibilityService";
import {ISeasonService} from "../Season/SeasonService";
import {OrgTeam} from "../../models/db/Enums/OrgTeam";

export interface IEloWorkerService {
    processAllRankouts(playerEloTuples: [number, number][]): Promise<number[]>

    processSalaryUpdates(playerIds: [number, number][]): Promise<Player[]>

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
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.EloDbService) eloDbService: IEloDbService;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.EligibilityService) eligibilityService: IEligibilityService;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;

    rankdownStopKey = "StopRankdowns"

    async processAllRankouts(playerEloTuples: [number, number][]): Promise<number[]> {
        const brokenPlayers = [];
        const rankoutPlayers = [];

        const logChannel = await this.ls.getLogChannel();
        const interval = Math.floor(playerEloTuples.length / 15);
        let i = 0;

        const progressBar = () => {
            const full = i > 2
                ? Array(Math.abs(Math.floor((i - 1) / interval))).join("=")
                : "";
            const empty = (playerEloTuples.length - i) > 2
                ? Array(Math.abs(Math.ceil((playerEloTuples.length - i) / interval))).join(" ")
                : "";
            return `\`[${full}${empty}]\``;
        };
        const message = await logChannel.send(progressBar());
        const noRankoutList = await this.getCurrentNoRankdownList();
        await this.ls.log("Ignoring players: " + JSON.stringify(noRankoutList, null, 2));
        for (const [playerId, playerElo] of playerEloTuples) {
            if (noRankoutList.includes(playerId.toString())) {
                await this.ls.log(`Skipping rankout for ${playerId} due to LO intervention.`);
                continue;
            }
            if (i++ % interval === 0) {
                await message.edit(progressBar());
            }
            try {
                const player = await this.playerService.getPlayerById(playerId);

                try {
                    //rankout PL Check. Not going to rankout during the season so will just rankout manually
                    /*
                    if (player.league === League.PREMIER && playerElo > 1800){
                        await this.eloService.processRankOut(player.id, this.leagueService.getLeagueUp(player.league), true);
                        rankoutPlayers.push(player.id);
                    }
                    */
                    //regular rankouts
                    if (player.league === League.FOUNDATION && playerElo >= 1750) {
                        await this.eloService.processRankOut(player.id, this.leagueService.getLeagueUp(player.league), true);
                        rankoutPlayers.push(player.id);

                    } else if ((player.league != League.FOUNDATION && player.league != League.PREMIER) && playerElo >= 1700) {
                        await this.eloService.processRankOut(player.id, this.leagueService.getLeagueUp(player.league), true);
                        rankoutPlayers.push(player.id);

                    }
                    else if (playerElo < 1200) {//Force Rankdown logic first
                        if (player.league === League.FOUNDATION) {
                            await this.ls.log(`${player.name} is performing insanely pooly in Foundation, and probably needs a coach to help them out`, `${Unicode.ELEVATOR} HELP NEEDED ${Unicode.ELEVATOR}`);
                            continue;
                        }
                        try {
                            const user = await this.client.users.fetch(player.discordId);
                            const embed = await this.discordEmbedService.getGenericEmbed("Forced Rank Down", "You have fallen below the elo threshold for a forced rankdown and will be placed into the league below", this.leagueService.getLeagueDown(player.league));
                            if (process.env?.PRODUCTION === "true") {
                                await user.send(embed);
                            } else {
                                const teams = await player.orgTeams.loadItems();
                                if (teams.some(t => t.orgTeam === OrgTeam.MLEDB_ADMIN)) {
                                    // Player is a developer, and should get the message for debug purposes
                                    await user.send(embed);
                                }
                            }

                            await this.eloService.processRankOut(player.id, this.leagueService.getLeagueDown(player.league), false);
                            rankoutPlayers.push(player.id);
                        } catch (e) {
                            if (!(e instanceof Error)) throw e;
                            console.warn(e.message, `Error notifying player ${playerId} of rank down eligibility`);
                        }


                    } else if (playerElo < 1300 && playerElo >= 1200) {
                        if (player.league === League.FOUNDATION) {
                            await this.ls.log(`${player.name} is performing pooly in Foundation, and probably needs a coach to help them out`, `${Unicode.ELEVATOR} HELP NEEDED ${Unicode.ELEVATOR}`);
                            continue;
                        }
                        try {
                            const user = await this.client.users.fetch(player.discordId);
                            const embed = await this.discordEmbedService.getGenericEmbed("Rank Down Available", `You are eligible to rank down.\nRanking down may cause you to be ineligible for playoffs.\nIf you would like to rank down, please run \`${BotPrefixes.EMILIO}rankdown\`. This will remain available for 24 hours, after which you will be unable to rank down unless notified again.`, this.leagueService.getLeagueDown(player.league));
                            if (process.env?.PRODUCTION === "true") {
                                await user.send(embed);
                            } else {
                                const teams = await player.orgTeams.loadItems();
                                if (teams.some(t => t.orgTeam === OrgTeam.MLEDB_ADMIN)) {
                                    // Player is a developer, and should get the message for debug purposes
                                    await user.send(embed);
                                }
                            }

                            await this.markPlayerRankdownNotice(playerId);
                        } catch (e) {
                            if (!(e instanceof Error)) throw e;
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
            await this.ls.warn(`I encountered errors with the following players:\n${JSON.stringify(brokenPlayers)}`);
        }
        if (rankoutPlayers.length) {
            await this.ls.log(`I ranked out the following players:\n${JSON.stringify(rankoutPlayers)}`);
        }
        await this.ls.log(Unicode.HANDS_HANDSHAKE, "Finished Rankouts");
        await this.setCurrentNoRankdownList([]);
        return rankoutPlayers;
    }

    async processSalaryUpdates(playerTuples: [number, number][]): Promise<Player[]> {
        const output = [];
        for (const [playerId, playerElo] of playerTuples) {
            const player = await this.playerService.getPlayerById(playerId, false);
            const newSalary = this.eloService.getSalaryByEloAndLeague(playerElo, player.league);
            if (player.salary !== newSalary) {
                await this.ls.log(`${player.id} | ${playerId} | Changing ${player.name}'s salary of ${player.salary} to be ${newSalary}`, "Salary Update");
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
