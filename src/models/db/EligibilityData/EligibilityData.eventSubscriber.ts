import { EntityName, EventArgs, EventSubscriber, MikroORM, RequestContext, Subscriber } from "@mikro-orm/core";
import { IEligibilityService } from "../../../services/Eligibility/EligibilityService";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { ITransactionService } from "../../../services/Transaction/TransactionService";
import { TYPES } from "../../../services/types";
import { EligibilityData } from "./EligibilityData.type";
import { addMinutes } from "date-fns";

@Subscriber()
export class EligibilityDataEventSubscriber implements EventSubscriber<EligibilityData> {
    @lazyInject(TYPES.EligibilityService) es: IEligibilityService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.TransactionService)
    transactionService: ITransactionService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    getSubscribedEntities(): EntityName<EligibilityData>[] {
        return [EligibilityData];
    }

    async afterCreate(args: EventArgs<EligibilityData>): Promise<void> {
        const player = await this.ps.getPlayerById(args.entity.player?.id ?? args.entity.player, ["team"]);
        console.log(player);
        if (player.team.division.name !== "Meta") {
            return;
        }
        const cutoffDate = await this.es.getCutoffDate();
        const now = addMinutes(new Date(), 1);
        const playerIsEligible = await this.es.isEligibleAtLeastOnceWithinInterval(player, cutoffDate, now, {
            addPoints: [args.entity],
        });
        if (!playerIsEligible) {
            return;
        }
        const playerWasEligibleAtDraft = await this.es.isEligibleAtLeastOnceWithinInterval(
            player,
            await this.es.getCutoffDate(this.es.draftLockCutoffTimestamp),
            this.es.draftLockCutoffTimestamp
        );
        if (playerWasEligibleAtDraft) {
            return;
        }
        const playerWasEligibleBetweenDraftAndNow = await this.es.isEligibleAtLeastOnceWithinInterval(
            player,
            new Date(this.es.draftLockCutoffTimestamp),
            new Date()
        );
        if (playerWasEligibleBetweenDraftAndNow) {
            return;
        }
        new Promise<void>((resolve, reject) => {
            RequestContext.create(this.orm.em, async () => {
                try {
                    await this.transactionService.releasePlayer(player, "Waivers");
                    resolve();
                } catch (e) {
                    reject(e);
                }
            });
        });
    }
}
