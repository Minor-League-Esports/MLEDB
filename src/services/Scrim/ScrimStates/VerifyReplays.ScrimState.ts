import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IReplayTeams, IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import { ILogService } from "../../Log/LogService";
import { IPlayerService } from "../../Player/PlayerService";
import { IScrimEmbedService } from "../ScrimEmbedService";
import { MikroORM } from "@mikro-orm/core";
import { EntityManager } from "@mikro-orm/postgresql";
import { SeriesReplay } from "../../../models/db/SeriesReplay/SeriesReplay.type";

class VerifyReplaysScrimState {
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    verifyReplays = async (scrim: ScrimInternal): Promise<void> => {
        // These functions return a string if they error out,
        // and we end up sending those strings to the player
        const checks = await Promise.all([
            this.generateConfirmationEmbed(scrim),
            this.checkTeams(scrim),
            this.checkDates(scrim),
            this.checkReplayIds(scrim),
        ]);
        const errors = checks.filter(e => e);

        if (errors.length) {
            await this.sis.setResetReplaysReason(scrim, errors.join("\n\n"));
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
        } else {
            await this.sis.setReplaysVerified(scrim);
            await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        }
    };

    /**
     * Make sure we are capable of generating a confirmation message.
     */
    private generateConfirmationEmbed = async (scrim: ScrimInternal): Promise<string | undefined> => {
        try {
            await this.ses.getOptsPendingReplayConfirm(scrim);
        } catch (e) {
            const msg = "Failed to generate confirmation message.";
            await this.ls.reportException(e, `${scrim.state} ${msg}`);
            return msg;
        }
    };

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
            const foundExpected: IReplayTeams[] = [];
            const foundReplay: IReplayTeams[] = [];
            const missingTeams: IReplayTeams[] = [];

            // Use every instead of forEach so we can break out with a falsy value
            expectedTeams.every(expectedTeamSet => {
                // Skip if we already found a team that we expected
                if (foundExpected.includes(expectedTeamSet)) {
                    return true;
                }
                const expectedTeamHashes = [
                    expectedTeamSet.blue
                        .map(p => p.id)
                        .sort()
                        .join(""),
                    expectedTeamSet.orange
                        .map(p => p.id)
                        .sort()
                        .join(""),
                ];
                replayTeams.every(replayTeamSet => {
                    // Skip if we have already found a replay that matches
                    if (foundReplay.includes(replayTeamSet)) {
                        return true;
                    }
                    const blueReplayHash = replayTeamSet.blue
                        .map(p => p.id)
                        .sort()
                        .join("");
                    const orangeReplayHash = replayTeamSet.orange
                        .map(p => p.id)
                        .sort()
                        .join("");

                    if (
                        expectedTeamHashes.includes(blueReplayHash) &&
                        expectedTeamHashes.includes(orangeReplayHash) &&
                        blueReplayHash !== orangeReplayHash
                    ) {
                        // We have found a good replay
                        foundExpected.push(expectedTeamSet);
                        foundReplay.push(replayTeamSet);
                        return false;
                    }
                    return true;
                });

                // Done checking replayTeams, we got a miss here
                if (!foundExpected.includes(expectedTeamSet)) {
                    missingTeams.push(expectedTeamSet);
                }
                return true;
            });

            await this.ls.debug(
                JSON.stringify(
                    replayTeams
                        .map(
                            r =>
                                `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange
                                    .map(p => p.name)
                                    .join(", ")}\n`
                        )
                        .join("\n"),
                    null,
                    2
                ),
                "replayTeams (players in this scrim who were found in the replay)"
            );
            await this.ls.debug(
                JSON.stringify(
                    expectedTeams
                        .map(
                            r =>
                                `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange
                                    .map(p => p.name)
                                    .join(", ")}\n`
                        )
                        .join("\n"),
                    null,
                    2
                ),
                "expectedTeams (the teams I am trying to find)"
            );
            await this.ls.debug(
                JSON.stringify(
                    missingTeams
                        .map(
                            r =>
                                `BLUE: ${r.blue.map(p => p.name).join(", ")} | ORANGE: ${r.orange
                                    .map(p => p.name)
                                    .join(", ")}\n`
                        )
                        .join("\n"),
                    null,
                    2
                ),
                "missingTeams (the teams that are in expectedTeams, but not replayTeams)"
            );

            if (missingTeams.length) {
                return `Expected replays not found:
${missingTeams
    .map(
        r => `\`BLUE  :\` ${r.blue.map(p => p.name).join(", ")}\n\`ORANGE:\` ${r.orange.map(p => p.name).join(", ")}\n`
    )
    .join("\n")}`;
            }
        } catch (e) {
            const msg = "Error attempting to verify teams in replays.";
            await this.ls.reportException(e, `${scrim.state} ${msg}`);
            return msg;
        }
    };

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
    };

    private checkReplayIds = async (scrim: ScrimInternal): Promise<string | undefined> => {
        const replayGuids = scrim.seriesReplays.map(sr => sr.matchGuid);
        const em: EntityManager = this.orm.em as EntityManager;
        await this.ls.log(JSON.stringify(replayGuids));
        const result: string[] = await em
            .createQueryBuilder(SeriesReplay)
            .select("matchGuid")
            .where({
                matchGuid: {
                    $in: replayGuids,
                },
            })
            .execute();
        if (result.length) {
            return "A replay you provided has already been submitted as part of another scrim or league series.";
        }
    };
}

const _scrimStateFunc = new VerifyReplaysScrimState();
export const verifyReplays = _scrimStateFunc.verifyReplays.bind(_scrimStateFunc);
