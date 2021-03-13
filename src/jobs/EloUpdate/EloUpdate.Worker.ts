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

class EloUpdateWorker extends BaseWorker {
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;

    readonly handler = async (): Promise<void> => {
        const players = await this.playerService.getAllPlayers(false);
        this.dls.log(Unicode.HANDS_MUSCLE, "Running Rankouts");
        const logChannel = await this.dls.getLogChannel();


        const brokenPlayers = [];
        const rankoutPlayers = [];
        let i = 0;

        const progressBar = () => `\`[${i > 1 ? Array(Math.floor((i-1) / 50)).join("=") : ""}${(players.length - i) > 1 ? Array(Math.ceil((players.length - i) / 50)).join(" ") : ""}]\``;
        const message = await logChannel.send(progressBar());

        for (const player of players) {
            if (i++ % 50 === 0) {
                await message.edit(progressBar());
            }
            try {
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
                        await this.eloService.processRankOut(player.id, this.leagueService.getLeagueDown(player.league), false);
                        rankoutPlayers.push(player.id);
                    }
                } catch (e) {
                    console.warn(e, `Error changing league or initializing elo for ${player.id}`);
                }
            } catch (e) {
                console.warn(e, `Error processing checking elo for ${player.id}`);
                brokenPlayers.push(player.id);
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