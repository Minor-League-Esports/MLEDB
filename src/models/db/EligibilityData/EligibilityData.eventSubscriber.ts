import {EntityName, EventArgs, EventSubscriber, Subscriber} from "@mikro-orm/core";
import {IEligibilityService} from "../../../services/Eligibility/EligibilityService";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ITransactionService} from "../../../services/Transaction/TransactionService";
import {TYPES} from "../../../services/types";
import {EligibilityData} from "./EligibilityData.type";

@Subscriber()
export class EligibilityDataEventSubscriber implements EventSubscriber<EligibilityData> {
    @lazyInject(TYPES.EligibilityService) es: IEligibilityService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.TransactionService) transactionService: ITransactionService;

    getSubscribedEntities(): EntityName<EligibilityData>[] {
        return [EligibilityData];
    }

    async afterCreate(args: EventArgs<EligibilityData>): Promise<void> {
        const player = await this.ps.getPlayerById(args.entity.player?.id ?? args.entity.player, ["team"]);
        console.log(player);
        if(player.team.division.name !== "Meta"){
            return;
        }
        const playerIsEligible = await this.es.isEligible(player);
        console.log(playerIsEligible);
        if(!playerIsEligible){
            return;
        }
        const playerWasEligibleAtDraft= await this.es.isEligible(player, new Date(this.es.draftLockCutoffTimestamp));
        console.log(playerWasEligibleAtDraft);
        if(playerWasEligibleAtDraft){
            return;
        }
        const playerWasEligibleBetweenDraftAndNow = await this.es.isEligibleAtLeastOnceWithinInterval(player, new Date(this.es.draftLockCutoffTimestamp), args.entity.created_at);
        console.log(playerWasEligibleBetweenDraftAndNow);
        if(playerWasEligibleBetweenDraftAndNow){
            return;
        }
        await this.transactionService.releasePlayer(player, "Waivers");
        // const playerJustBecameEligibleForFirstTimeSinceDraft = [true, false, false] === await Promise.all([
        //     this.es.isEligible(player), // eligible right now
        //     this.es.isEligible(player, new Date(this.es.draftLockCutoffTimestamp)), // eligible at draft
        //     this.es.isEligibleAtLeastOnceWithinInterval(player, new Date(this.es.draftLockCutoffTimestamp), args.entity.created_at) // eligible between draft lock and right now
        // ]);
        
        // // if the player just became eligible, and is not on a team, they need to go to waivers
        // if (playerJustBecameEligibleForFirstTimeSinceDraft) {
        //     await this.transactionService.releasePlayer(player, "Waivers");
        // }
    }
}
