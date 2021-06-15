import { Client, Discord, On } from "@typeit/discord";
import * as Path from "path";
import { fileExtension } from "../constants";
import { BaseBot } from "./BaseBot";
import { IScrimStateService } from "../services/Scrim/ScrimStateService";
import { lazyInject } from "../services/inversify.config";
import { TYPES } from "../services/types";
import { ILogService } from "../services/Log/LogService";

@Discord("!", {
    import: [
        Path.join(__dirname, "commands", "ProofOfConcept", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Emilio", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Emilia", `*.command${fileExtension}`),

        Path.join(__dirname, "commands", "Administration", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Fun", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Management", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Scrim", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Replays", `*.command${fileExtension}`),
    ],
})
export abstract class ProofOfConceptBot extends BaseBot {
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;

    protected constructor() {
        super();

        this.status = {
            name: "with new features.",
            type: "PLAYING",
        };
    }

    @On("ready")
    async onReady(): Promise<void> {
        await this.ls.log("Running onReady...", `Logged in as ${this.client.user?.tag}!`);
        await this.ls.debug("Debug logs are showing!", "Debug Status");
        this.client.user?.setActivity(this.status);
        await this.scrimStateService.onReady();
    }
}
