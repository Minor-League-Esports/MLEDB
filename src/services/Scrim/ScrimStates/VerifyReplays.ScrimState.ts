import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimPendingService } from "../ScrimPendingService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import {IDiscordLogService} from "../../DiscordLog/DiscordLogService";
import {IPlayerService} from "../../Player/PlayerService";

class VerifyReplaysScrimState {
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;

    verifyReplays = async (scrim: ScrimInternal): Promise<void> => {
        // These functions return a string if they error out,
        // and we end up sending those strings to the player
        const checks = await Promise.all([
            this.generateConfirmationEmbed(scrim),
            this.checkTeams(scrim),
            this.checkDates(scrim)
        ]);
        const errors = checks.filter(e => e);
        
        if (errors.length) {
            await this.sis.setResetReplaysReason(scrim, errors.join("\n\n"));
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
        }
        else { 
            await this.sis.setReplaysVerified(scrim);
            await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        }
    };

    /**
     * Make sure we are capable of generating a confirmation message.
     */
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

    /**
     * Check every replay's teams to see if we can match all of our expected teams to a replay.
     */
    private checkTeams = async (scrim: ScrimInternal): Promise<string | undefined> => { 
        try {
            const replayTeams = await this.sis.getReplayTeams(scrim);
            const expectedTeams = await this.sis.getExpectedReplayTeams(scrim);

            // Filter expectedTeams to find all expected teams that cannot be matched to a replayTeam.
            // For each expectedTeam, find a replayTeam where every player on BLUE 
            // can be matched to BLUE on the expectedTeam, and likewise with orange.
            // If BLUE to BLUE doesn't work, try BLUE to ORANGE as well.
            // Since we're only looking for replays that DON'T match, 
            // return the expectedTeam if we failed to find matches.
            const missingTeams = expectedTeams.filter(eT => replayTeams.find(rT => {
                const rightTeam =
                    rT.blue.every(rP => eT.blue.find(eP => eP.discordId === rP.discordId)) &&
                    rT.orange.every(rP => eT.orange.find(eP => eP.discordId === rP.discordId));
                const wrongTeam = 
                    rT.blue.every(rP => eT.orange.find(eP => eP.discordId === rP.discordId)) &&
                    rT.orange.every(rP => eT.blue.find(eP => eP.discordId === rP.discordId));
                return !rightTeam && !wrongTeam;
            }));

            await this.dls.debug(JSON.stringify(replayTeams.map(r => `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange.map(p => p.name).join(", ")}\n`).join("\n"), null, 2), "replayTeams (players in this scrim who were found in the replay)");
            await this.dls.debug(JSON.stringify(expectedTeams.map(r => `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange.map(p => p.name).join(", ")}\n`).join("\n"), null, 2), "expectedTeams (the teams I am trying to find)");
            await this.dls.debug(JSON.stringify(missingTeams.map(r => `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange.map(p => p.name).join(", ")}\n`).join("\n"), null, 2), "missingTeams (the teams that are in expectedTeams, but not replayTeams)");

            if (missingTeams.length) {
                return `Expected replays not found:
${missingTeams.map(r => `\`BLUE  :\` ${r.blue.map(p => p.name).join(", ")}\n\`ORANGE:\` ${r.orange.map(p => p.name).join(", ")}\n`).join("\n")}`;
            }
        }
        catch (e) { 
            const msg = "Error attempting to verify teams in replays.";
            await this.dls.reportException(e, `${scrim.state} ${msg}`);
            return msg;
        }
    }

    /**
     * Ensure the replays are "fresh".
     * Replays don't have time zones, they're in local time of whatever machine saves the replay.
     * Due to this, we have to be really liberal with how stale a replay can be before we prevent it from working.
     * I chose 26 hours, because that's 3 hours longer than the oldest a valid replay could appear.
     * 26 hours -> a replay played 3 hours ago in a time zone 23 hours behind us.
     */
    private checkDates = async (scrim: ScrimInternal): Promise<string | undefined> => { 
        const currentDate = +new Date();
        for (const sr of scrim.seriesReplays) { 
            const replayDate = +new Date(sr.played);
            if (currentDate - replayDate > 1000 * 60 * 60 * 26) { 
                return "Your replays appear too old to count for a current scrim.";
            }
        }
    }
}

const _scrimStateFunc = new VerifyReplaysScrimState();
export const verifyReplays = _scrimStateFunc.verifyReplays.bind(_scrimStateFunc);
