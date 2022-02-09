import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Redis} from "ioredis";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {ILogService} from "../../../services/Log/LogService";
import {Unicode} from "../../../models/db/Enums/Unicode";
import { RequestContextGuard } from "../../guards/RequestContextGuard";

export abstract class LeagueOpsCommand {
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.Redis) redis: Redis;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    private getRedisKey(key: string) {
        return `emilio:${key}`;
    }

    @Command("say")
    @Guard(
        AuthenticationGuard(AuthenticationTier.ADMIN),
        RequestContextGuard
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Speak, boy.",
    })
    @MLECommand()
    async say(command: CommandMessage): Promise<void> {
        const rizAndSov = [
            "190866782926536704",
            "112140878637707264",
            "353194025995730945"
        ];
        if (rizAndSov.includes(command.author.id)) {
            const channel = command.mentions.channels.first();
            if (channel) {
                channel.send(await this.des.getEmbed({
                    includeBranding: false,
                    desc: command.content.replace(`<#${channel.id}>`, "").replace(`${command.prefix}say`, "").trim()
                }))
                    .catch(e => {
                        this.ls.reportException(e, `Error saying words\n\`IN:\` #${channel.name}\n\`ON:\` ${channel.guild.name}`);
                    });
            }
        }
    }

    @Command("report")
    @Guard(
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Mark for future reference.",
    })
    @MLECommand()
    async report(command: CommandMessage): Promise<void> {
        command.react(`${Unicode.CHECKMARK_GREEN}`);
    }

    @Command("adi :number")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:adi", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "brick by boring brick",
    })
    @MLECommand()
    async adi(command: CommandMessage): Promise<void> {
        const key = this.getRedisKey("adi");
        const key2 = this.getRedisKey("adi2");
        let count = Number(await this.redis.get(key));
        await this.redis.get(key2)
            ? await this.redis.set(key, Math.max(--count, 1))
            : await this.redis.set(key, Math.min(++count, 199));
        if (count >= 199) await this.redis.set(key2, +true);
        if (count <= 1) await this.redis.del(key2);
        command.channel.send(Unicode.BRICK.repeat(count));
    }

    @Command("bw")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:bw", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "galaxy brain",
    })
    @MLECommand()
    async bw(command: CommandMessage): Promise<void> {
        const key = this.getRedisKey("bw");
        const bool = Boolean(await this.redis.get(key));
        await this.redis.set(key, bool ? +false : +true);
        bool
            ? command.reply("KISSEWDAKHTKISS")
            : command.reply("Keep it Simple Stupid Except We Don't Actually Know How To Keep It Simple Stupid");
    }

    @Command("kd")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:kd", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "KD",
    })
    @MLECommand()
    async kd(command: CommandMessage): Promise<void> {
        command.reply("_ _");
    }

    @Command("maple")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:maple", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Oh, Canada...",
    })
    @MLECommand()
    async maple(command: CommandMessage): Promise<void> {
        command.reply(":flag_ca: Sorry. :flag_ca:");
    }

    @Command("ondo")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:ondo", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "ondofir",
    })
    @MLECommand()
    async ondo(command: CommandMessage): Promise<void> {
        const responses = [
            "*Does not approve.*",
            "*Probably loves you.*",
            "*Why would you do that?*",
            "*Don't make me rank you out.*",
            "https://cdn.discordapp.com/attachments/532946038080798730/709472004750704711/unknown.png",
            "https://cdn.discordapp.com/attachments/532946038080798730/709472405914910840/unknown.png"
        ];
        command.channel.send(responses[Math.floor(Math.random() * responses.length)]);
    }

    @Command("sleegi")
    @Guard(
        AuthenticationGuard(AuthenticationTier.ADMIN),
        RateLimitGuard("lo:sleegi", 5)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "haha lol sleegi",
    })
    @MLECommand()
    async sleegi(command: CommandMessage): Promise<void> {
        const key = this.getRedisKey("sleegi");
        const count = Number(await this.redis.get(key)) || 1;
        await this.redis.set(key, count + 1);
        command.channel.send(`<@125180434924437504> has been pinged ${count} times!`);
    }

    @Command("riz")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:riz", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "@Riz",
    })
    @MLECommand()
    async riz(command: CommandMessage): Promise<void> {
        command.channel.send("neck");
    }

    @Command("zb")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:zb", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "ZeeBeeCool",
    })
    @MLECommand()
    async zb(command: CommandMessage): Promise<void> {
        command.channel.send("https://tinyurl.com/rmblmv8");
    }

    @Command("soviet")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:sov", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async sov(command: CommandMessage): Promise<void> {
        command.channel.send("***The Crucifixion of Morality***\n\n*The Crucifixion of Morality is an image of 69 horseshoe crabmen and an alpaca. The alpaca is striking a menacing pose. The 69 horseshoe crabmen are burning.* \nhttps://cdn.mlesports.dev/public/The_Crucifixion_of_Morality.png");
    }

    @Command("kunics")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:kunics", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async kunics(command: CommandMessage): Promise<void> {
        command.channel.send("***P I V O T***\n***I V O T***\n***V O T***\n***O T***\n***T***");
    }

    @Command("haim")
    @Guard(
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lo:haim", 5)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER
    })
    async haim(command:CommandMessage):Promise<void>{
        command.channel.send("https://cdn.discordapp.com/attachments/670665177863028750/940985245786837022/ezgif.com-gif-maker_1.gif");
    }
}