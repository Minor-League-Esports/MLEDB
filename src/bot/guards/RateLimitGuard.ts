import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {GuardFunction} from "@typeit/discord";
import {IRateLimitService} from "../../services/RateLimit/RateLimitService";
import {MessageEmbed} from "discord.js";
import {IBrandingService} from "../../services/Branding/BrandingService";

class RateGuard {
    @lazyInject(TYPES.RateLimitService) rateLimitService: IRateLimitService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;

    Init(commandId: string, timeout: number): GuardFunction<"message"> {
        return async (
            [message],
            client,
            next
        ) => {
            const result = await this.rateLimitService.limit(message.author.id, commandId, timeout);
            if (result.success) {
                await next();
            } else {
                const response = new MessageEmbed()
                    // .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN))
                    // .setThumbnail(await this.brandingService.getLeagueBadge(League.UNKNOWN))
                    .setTitle("Please wait!")
                    .setDescription(`You must wait another \`${result.timeLeft}\` seconds before you can run this command again.`)
                    .setFooter(
                        `${await this.brandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US", {timeZone: "America/New_York"})}`
                    );
                await message.reply(response);
            }
        };
    }
}

const output = new RateGuard();
export const RateLimitGuard = output.Init.bind(output);