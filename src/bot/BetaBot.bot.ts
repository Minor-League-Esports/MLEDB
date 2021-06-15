import { Client, Discord, On, Once } from "@typeit/discord";
import * as Path from "path";
import { fileExtension } from "../constants";
import { BaseBot } from "./BaseBot";
import { lazyInject } from "../services/inversify.config";
import { TYPES } from "../services/types";
import { Guild, GuildMember, MessageReaction, Role, TextChannel, User } from "discord.js";
import { ILogService } from "../services/Log/LogService";
import { IScrimStateService } from "../services/Scrim/ScrimStateService";
import { MikroORM } from "@mikro-orm/core";

@Discord("!", {
    import: [
        Path.join(__dirname, "commands", "Management", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Administration", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Replays", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Scrim", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Fun", `*.command${fileExtension}`),
    ],
})
export abstract class BetaBot extends BaseBot {
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    protected constructor() {
        super();
    }

    @On("ready")
    async onReady(): Promise<void> {
        await this.ls.log("Running onReady...", `Logged in as ${this.client.user?.tag}!`);
        this.client.user?.setActivity(this.status);

        const schemaGenerator = this.orm.getSchemaGenerator();
        await this.ls.log(
            `<@!112140878637707264>${await schemaGenerator.getUpdateSchemaSQL(false, true)}`,
            "SQL Update Script"
        );
        await this.scrimStateService.onReady();
    }

    @Once("ready")
    async PrepareToGiveBetaRole(): Promise<void> {
        const betaServer = this.client.guilds.resolve("808031593339420682") as Guild;
        const helpChannel = betaServer.channels.resolve("808102275515547670") as TextChannel;
        const helpMessage = (await helpChannel.messages.fetch({ limit: 1 })).array()[0];
        const testerRole = betaServer.roles.cache.find(r => r.name === "Beta Tester") as Role;
        await helpMessage.react("✅");

        const filterFunction = (messageReaction: MessageReaction) => messageReaction.emoji.name === "✅";
        const collector = helpMessage.createReactionCollector(filterFunction);
        collector.on("collect", async (reaction: MessageReaction, user: User) => {
            const member = (await betaServer.members.fetch(user)) as GuildMember;
            await member.roles.add(testerRole);
            await reaction.users.remove(user);
        });
    }
}
