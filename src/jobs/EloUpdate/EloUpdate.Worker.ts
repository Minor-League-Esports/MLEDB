import {BaseWorker, Jobs} from "../helpers";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {IEloDbService} from "../../services/Elo/EloDbService";
import {IPlayerService} from "../../services/Player/PlayerService";
import {MikroORM} from "@mikro-orm/core";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {IEloService} from "../../services/Elo/EloService";
import {ILeagueService} from "../../services/League/LeagueService";
import {Unicode} from "../../models/db/Enums/Unicode";
import {League} from "../../models/db/Enums/League";
import {Client} from "@typeit/discord";
import {IDiscordEmbedService} from "../../services/DiscordEmbedService/DiscordEmbedService";
import {DMChannel, TextChannel} from "discord.js";

class EloUpdateWorker extends BaseWorker {
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.DiscordEmbedService) discordEmbedService: IDiscordEmbedService;

    readonly handler = async (): Promise<void> => {
        const playerIds = await this.eloDbService.getRankOutEligiblePlayerIds();
        this.dls.log(Unicode.HANDS_MUSCLE, "Running Rankouts");
        const logChannel = await this.dls.getLogChannel();

        const interval = Math.floor(playerIds.length / 15);
        const brokenPlayers = [];
        const rankoutPlayers = [];
        let i = 0;

        const progressBar = () => `\`[${i > 2 ? Array(Math.floor((i-1) / interval)).join("=") : ""}${(playerIds.length - i) > 2 ? Array(Math.ceil((playerIds.length - i) / interval)).join(" ") : ""}]\``;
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
                            const embed = await this.discordEmbedService.getGenericEmbed("Rank down available", "You are eligible to rank down.\nRanking down may cause you to be ineligible for playoffs.\nIf you would like to rank down, please run `!rank down`", this.leagueService.getLeagueDown(player.league));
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
    };

    jobType(): Jobs {
        return Jobs.ELO_UPDATE;
    }

}

const _EloUpdateWorker = new EloUpdateWorker();
export {_EloUpdateWorker as EloUpdateWorker};