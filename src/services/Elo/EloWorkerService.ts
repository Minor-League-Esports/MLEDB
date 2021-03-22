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

export interface IEloWorkerService {
    processAllRankouts(playerIds: number[]): Promise<void>

    processSalaryUpdates(playerIds: Record<number, number>): Promise<Player[]>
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


    async processAllRankouts(playerIds: number[]): Promise<void> {
        const brokenPlayers = [];
        const rankoutPlayers = [];

        const logChannel = await this.dls.getLogChannel();
        const interval = Math.floor(playerIds.length / 15);
        let i = 0;

        const progressBar = () => {
            const full = i > 1
                ? Array(Math.abs(Math.floor((i - 1) / interval))).join("=")
                : "";
            console.log(full);
            const empty = (playerIds.length - i) > 1
                ? Array(Math.abs(Math.ceil((playerIds.length - i) / interval))).join(" ")
                : "";
            console.log(empty);
            return `\`[${full}${empty}]\``;
        };
        const message = await logChannel.send(progressBar());


        for (const playerId of playerIds) {
            if (i++ % interval === 0) {
                await message.edit(progressBar());
            }
            try {
                const player = await this.playerService.getPlayerById(playerId);
                const {min, max} = await this.eloDbService.getMinMaxEloDataForPlayer(player.id);
                try {
                    if (max.elo >= 1700) {
                        if (player.league === League.PREMIER) {
                            await this.dls.log(`${player.name} is performing *exceptionally* well in Premier, and probably needs to go find an org to play for`, `${Unicode.HANDS_MUSCLE} RLCS TIME ${Unicode.HANDS_MUSCLE}`);
                            continue;
                        }
                        await this.eloService.processRankOut(player.id, this.leagueService.getLeagueUp(player.league), true);
                        rankoutPlayers.push(player.id);
                    } else if (min.elo < 1300) {
                        if (player.league === League.FOUNDATION) {
                            await this.dls.log(`${player.name} is performing pooly in Foundation, and probably needs a coach to help them out`, `${Unicode.ELEVATOR} HELP NEEDED ${Unicode.ELEVATOR}`);
                            continue;
                        }
                        try {
                            const user = await this.client.users.fetch(player.discordId);
                            const embed = await this.discordEmbedService.getGenericEmbed("Rank down available", `You are eligible to rank down.\nRanking down may cause you to be ineligible for playoffs.\nIf you would like to rank down, please run \`${BotPrefixes.EMILIO}rankdown\``, this.leagueService.getLeagueDown(player.league));
                            await user.send(embed);
                        } catch (e) {
                            console.warn(e, `Error notifying player ${playerId} of rank down eligibility`);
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
        return;
    }

    async processSalaryUpdates(playerIds: Record<number, number>): Promise<Player[]> {
        const output = [];
        for (const playerId in playerIds) {
            const player = await this.playerService.getPlayerById(parseInt(playerId), false);
            const newSalary = await this.eloService.getSalaryByEloAndLeague(playerIds[playerId], player.league);
            if(player.salary !== newSalary) {
                player.salary = newSalary;
                output.push(player);
            }
        }
        return output;
    }
}