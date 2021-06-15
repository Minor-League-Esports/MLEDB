import { Client, Discord, On } from "@typeit/discord";
import * as Path from "path";
import { fileExtension } from "../constants";
import { BaseBot } from "./BaseBot";
import { lazyInject } from "../services/inversify.config";
import { TYPES } from "../services/types";
import { IScrimStateService } from "../services/Scrim/ScrimStateService";
import { MikroORM } from "@mikro-orm/core";
import { Unicode } from "../models/db/Enums/Unicode";
import { ILogService } from "../services/Log/LogService";
import { BotPrefixes } from "../models/db/Enums/BotPrefixes";

@Discord(BotPrefixes.EMILIO, {
    import: [
        Path.join(__dirname, "commands", "Emilio", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Replays", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Management", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Administration", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${fileExtension}`),
    ],
})
export abstract class EmilioBot extends BaseBot {
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    protected constructor() {
        super();

        this.status = {
            name: `with fire. ${Unicode.FIRE}`,
            type: "PLAYING",
        };
    }

    @On("ready")
    async onReady(): Promise<void> {
        await this.ls.log("Running onReady...", `Logged in as ${this.client.user?.tag}!`);
        this.client.user?.setActivity(this.status);
    }
}
