import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IHelpCommandService} from "../../../services/HelpCommand/HelpCommandService";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
// import {HelpCommandInfo} from "../../../models/internal/HelpCommandInfo/HelpCommandInfo";
import {Message, MessageReaction} from "discord.js";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";

// const PAGE_SIZE = 10;
const LEFT_ARROW_EMOJI = "⬅️";
const RIGHT_ARROW_EMOJI = "➡️";

export abstract class HelpCommand {

    _page = 0;

    @lazyInject(TYPES.HelpCommandService) helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @Command("help")
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER,
        description:"Help Menu",
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @MLECommand()
    async help(command: CommandMessage): Promise<void> {
        // const permissionLevel = await this.AuthenticationService.getPermissionLevelByDiscordId(command.author.id);
        // const output: HelpCommandInfo[] = await this.helpCommandService.getFilteredCommandByAuthTier(permissionLevel);

        const helpEmbed = await command.reply("Help");
        await helpEmbed.react(LEFT_ARROW_EMOJI);
        await helpEmbed.react(RIGHT_ARROW_EMOJI);

        // Set up reaction collector
        const collector = new MultiMessageCollectorHelper(command);
        const paginateFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            console.log(`You reacted with: ${reaction.emoji}`);
            await command.reply(`You reacted with: ${reaction.emoji}`);
            return [CollectorHelperExitStatus.WAIT];
        };
        collector.add(paginateFunc, {collectorType: CollectorType.REACTION, collectorTarget: helpEmbed, timeout: 5000}, {resetTimerOnWait: true});
        collector.finally(async (messages: Map<string, Message>) => {
            console.log(messages);
            command.reply("Help command timed out");
        });
        collector.start();
        


        // // Split help commands into groups of PAGE_SIZE
        // const paginated = [];
        // for (let i = 0; i < output.length; i += PAGE_SIZE) {
        //     paginated.push(output.slice(i, i+PAGE_SIZE));
        // }

        // paginated.forEach(async page => {
        //     const helpEmbed = new MessageEmbed()
        //         .setColor("#2A4B82")
        //         .setThumbnail("https://i.imgur.com/6anH1sI.png")
        //         .setTitle("Command List")
        //         .setDescription(`All available commands for <@${command.author.id}>`);

        //     page.forEach(o =>
        //         helpEmbed.addField(
        //             `${o.prefix}${o.command} ${o.arguments.map(a => `[${a}]`).join(" ")}`,
        //             o.description
        //         ));

        //     await command.reply(helpEmbed);
        // });
    }
}