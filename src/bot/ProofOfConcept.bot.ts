import {Discord, On} from "@typeit/discord";
import * as Path from "path";
import {fileExtension} from "../constants";
import {BaseBot} from "./BaseBot";
import {IScrimStateService} from "../services/Scrim/ScrimStateService";
import {lazyInject} from "../services/inversify.config";
import {TYPES} from "../services/types";

@Discord("!", {
    import: [
        Path.join(__dirname, "commands", "ProofOfConcept", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Management", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Administration", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Scrim", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Fun", `*.command${fileExtension}`)
    ]
})
export abstract class ProofOfConceptBot extends BaseBot{
    @On("ready")
    async onReady(): Promise<void> {
        console.log("Running onReady...");
        await this.scrimStateService.onReady();
    }

    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    protected constructor() {
        super();
        console.log("Instantiating bot!");
    }
}