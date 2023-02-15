import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {MessageEmbed} from "discord.js";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Redis} from "ioredis";

export abstract class WipeRedisCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService
    @lazyInject(TYPES.Redis) redis: Redis;

    @Command("requestQueueWipe")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("requestQueueWipe", 1200) // 5 minutes
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Request to wipe all current scrim information from the queue",
        documentation: {
            verboseDescription: "This command will ask a developer to approve clearing the scrim queue, you can use it if you are experiencing problems trying to queue for scrims",
        }
    })
    async requestQueueWipe(message: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await message.reply(embed);
    }

    @Command("wipeQueue")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Wipe all current scrim information from the queue",
        documentation: {
            verboseDescription: "This command will wipe all current queues, and scrims, allowing stuck players to be unstuck",
        }
    })
    async wipeQueue(message: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await message.reply(embed);
    }

    private async _wipe(): Promise<void> {
        return new Promise<void>((resolve) => {
            const stream = this.redis.scanStream({match: "scrim*"});
            const pipeline = this.redis.pipeline();
            stream.on("data", async (keys) => {
                pipeline.del(...keys);
            });
            stream.on("end", async () => {
                await pipeline.exec();
                resolve();
            });
        });
    }
}
