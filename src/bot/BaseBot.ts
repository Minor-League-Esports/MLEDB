import { ArgsOf, On } from "@typeit/discord";
import { PlayerInput } from "../models/db/Player/Player.inputs";
import { lazyInject } from "../services/inversify.config";
import { TYPES } from "../services/types";
import { IPlayerService } from "../services/Player/PlayerService";
import { ActivityType } from "discord.js";
import { ILogService } from "../services/Log/LogService";

export abstract class BaseBot {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    status: {
        name: string;
        type: ActivityType;
    };

    constructor() {
        this.status = {
            name: "Pocket League",
            type: "PLAYING",
        };
    }

    @On("guildMemberRemove")
    async onGuildMemberRemove([member]: ArgsOf<"guildMemberRemove">): Promise<void> {
        await this.ls.log(`This guy was yeeted or self yeeted:  ${member.displayName}`);
        const player = await this.playerService.getPlayerByDiscordId(member.id);
        await this.ls.log(`Their previous team was: ${player.team.name}`);
        const playerInput = new PlayerInput();
        playerInput.team = "FP";
        await this.playerService.updatePlayer(playerInput, player.id);
        const player2 = await this.playerService.getPlayerByDiscordId(member.id);
        await this.ls.log(`Their new team is: ${player2.team.name}`);
    }
}
