import {Client, Discord, On} from "@typeit/discord";
import * as Path from "path";
import {fileExtension} from "../constants";
import {BaseBot} from "./BaseBot";
import {lazyInject} from "../services/inversify.config";
import {TYPES} from "../services/types";
import {IScrimStateService} from "../services/Scrim/ScrimStateService";
import {MikroORM} from "@mikro-orm/core";
import {Unicode} from "../models/db/Enums/Unicode";
import {ILogService} from "../services/Log/LogService";
import {BotPrefixes} from "../models/db/Enums/BotPrefixes";
import {KnownServers} from "../models/internal/KnownServers";
import {GuildMember, PartialGuildMember} from "discord.js";

@Discord(BotPrefixes.EMILIO, {
    import: [
        Path.join(__dirname, "commands", "Emilio", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Replays", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Management", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Administration", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${fileExtension}`)
    ]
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
            type: "PLAYING"
        };
    }

    @On("ready")
    async onReady(): Promise<void> {
        await this.ls.log("Running onReady...", `Logged in as ${this.client.user?.tag}!`);
        this.client.user?.setActivity(this.status);
    }

    @On("guildMemberUpdate")
    async onGuildMemberUpdate(memberTuple: [(GuildMember | PartialGuildMember), GuildMember]): Promise<void> {
        const newMember = memberTuple[1];
        const oldMember = memberTuple[0];

        const nicknameDiff = oldMember.nickname !== newMember.nickname;
        const roleDiff = newMember.roles.cache.difference(oldMember.roles.cache).size;

        if (!nicknameDiff && !roleDiff) {
            return;
        }
        const changedRoles = newMember.roles.cache.difference(oldMember.roles.cache);

        const rolesAdded = changedRoles.filter(role => newMember.roles.cache.has(role.id));
        const rolesRemoved = changedRoles.filter(role => !newMember.roles.cache.has(role.id));


        for (const guild_id of Object.values(KnownServers)) {
            if (guild_id === KnownServers.MLE_MAIN) { //skip main server
                continue;
            }
            try {
                const guild = await this.client.guilds.fetch(guild_id);
                try {
                    const member = await guild.members.fetch(newMember.user.id);
                    if (nicknameDiff && newMember.nickname) {
                        try {
                            await member.setNickname(newMember.nickname);

                        } catch {
                            await this.ls.log("Issue with Nickname being null");
                        }
                    }
                    if (roleDiff) {
                        rolesAdded.forEach(role => {
                            const findRole = guild.roles.cache.find(r => r.name === role.name);
                            if (findRole && !member.roles.cache.has(findRole.id)) {
                                member.roles.add(findRole).catch(() => this.ls.log("Could not add role to user")); //actually display some information here
                            }
                        });
                        rolesRemoved.forEach(role => {
                            const findRole = guild.roles.cache.find(r => r.name === role.name);
                            if (findRole && member.roles.cache.has(findRole.id)) {
                                member.roles.remove(findRole).catch(() => this.ls.log("Could not remove role to user")); //actually display some information here
                            }
                        });
                    }

                } catch {
                    await this.ls.log("ERROR UPDATING USER", `COULD NOT UPDATE ${newMember.user.tag} in ${guild.name}`);
                }
            } catch {
                await this.ls.log("Could not find Guild", `Guild ${guild_id}`);
            }
        }
    }
}

