import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { RateLimitGuard } from "../../guards/RateLimitGuard";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import { MessageEmbed, MessageReaction, User } from "discord.js";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { League } from "../../../models/db/Enums/League";
import { Unicode } from "../../../models/db/Enums/Unicode";
import { Redis } from "ioredis";

export abstract class WipeRedisCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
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
            verboseDescription:
                "This command will ask a developer to approve clearing the scrim queue, you can use it if you are experiencing problems trying to queue for scrims",
        },
    })
    async requestQueueWipe(message: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN))
            .setTitle(`${message.author.username} has requested a queue wipe`)
            .setDescription(`Please confirm with ${Unicode.CHECKMARK_GREEN}`);

        await message.channel.send("<@&808032074220306432>");
        const embedMessage = await message.channel.send(embed);

        const collector = new MultiMessageCollectorHelper(message);
        collector.add(
            async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
                if (!(await message?.guild?.members.fetch(user.id))?.roles.resolveID("808032074220306432")) {
                    return [CollectorHelperExitStatus.WAIT];
                } else {
                    await this._wipe();
                    await message.channel.send("Queue has been wiped");
                    if (embedMessage.deletable) await embedMessage.delete();
                    if (message.deletable) await message.delete();
                    return [CollectorHelperExitStatus.SUCCESS];
                }
            },
            {
                collectorTarget: embedMessage,
                filter: () => true,
                timeout: 600000, // 10 minutes
            }
        );
    }

    @Command("wipeQueue")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Wipe all current scrim information from the queue",
        documentation: {
            verboseDescription:
                "This command will wipe all current queues, and scrims, allowing stuck players to be unstuck",
        },
    })
    async wipeQueue(message: CommandMessage): Promise<void> {
        await this._wipe();
        await message.reply("Done.");
    }

    private async _wipe(): Promise<void> {
        return new Promise<void>(resolve => {
            const stream = this.redis.scanStream({ match: "scrim*" });
            const pipeline = this.redis.pipeline();
            stream.on("data", async keys => {
                pipeline.del(...keys);
            });
            stream.on("end", async () => {
                await pipeline.exec();
                resolve();
            });
        });
    }
}
