import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimPendingService } from "../ScrimPendingService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import {IDiscordLogService} from "../../DiscordLog/DiscordLogService";
// import {Player} from "../../../models/db/Player/Player.type";
// import {ScrimType} from "../../../models/db/Enums/ScrimType";
import {IPlayerService} from "../../Player/PlayerService";
import {Snowflake} from "discord.js";
import {Color} from "../../../models/db/Enums/Color";

class VerifyReplaysScrimState {
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;

    verifyReplays = async (scrim: ScrimInternal): Promise<void> => {
        const errors = (await Promise.all([
            this.generateConfirmationEmbed(scrim),
            this.checkTeams(scrim)
        ])).map(e => e);
        
        if (errors.length) {
            await this.sis.setResetReplaysReason(scrim, errors.join("\n"));
        }
        else { 
            await this.sis.setReplaysVerified(scrim);
            await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        }
    };

    private generateConfirmationEmbed = async (scrim: ScrimInternal): Promise<string | undefined> => {
        try {
            await this.scrimPendingService.getReplayConfirmationEmbed(scrim);
        }
        catch (e) {
            const msg = "Failed to generate confirmation message.";
            await this.dls.reportException(e, `${scrim.state} ${msg}`);
            return msg;
        }
    }

    private checkTeams = async (scrim: ScrimInternal): Promise<string | undefined> => { 
        try {
            const teamDiscordIds: Array<Array<Array<Snowflake>>> = [];
            for (const sr of scrim.seriesReplays) {
                if (!sr.playerCoreStatsArray) {
                    throw new Error("Expected PlayerCoreStatsArray not found!");
                }
                if (!sr.teamStatsArray) {
                    throw new Error("Expected TeamStatsArray not found!");
                }
                const blue: Array<Snowflake> = [];
                const orange: Array<Snowflake> = [];
                for (const playerDiscordId of scrim.playerDiscordIds) { 
                    const pcs = sr.playerCoreStatsArray.find(e => e.player.discordId === playerDiscordId);
                    if (!pcs) {
                        const player = await this.playerService.getPlayerByDiscordId(playerDiscordId);
                        throw new Error(`${player.name} not found in series replay.`);
                    }
                    else {
                        if (pcs.color === Color.BLUE) {blue.push(playerDiscordId);}
                        if (pcs.color === Color.ORANGE) {orange.push(playerDiscordId);}
                    }
                }
                teamDiscordIds.push([blue, orange]);
            }
            
            // switch (scrim.scrimType) {
            //     case ScrimType.BEST_OF: {
            //         const expectedTeams = await Promise.all([
            //             this.sis.getTeamBlue(scrim),
            //             this.sis.getTeamOrange(scrim)
            //         ]);
            //         for (const game of teamDiscordIds) { 

            //         }
            //         break;
            //     }

            //     case ScrimType.ROUND_ROBIN: { 
            //         const expectedTeams = await this.sis.getTeamGameOrder(scrim);
            //         for (const game of teamDiscordIds) {

            //         }
            //         break;
            //     }
            // }
        }
        catch (e) { 
            const msg = "Incorrect set of teams detected.";
            await this.dls.reportException(e, `${scrim.state} ${msg}`);
            return msg;
        }
    }
}

const _scrimStateFunc = new VerifyReplaysScrimState();
export const verifyReplays = _scrimStateFunc.verifyReplays.bind(_scrimStateFunc);
