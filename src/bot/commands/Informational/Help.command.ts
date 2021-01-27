import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IHelpCommandService} from "../../../services/HelpCommand/HelpCommandService";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {HelpCommandInfo} from "../../../models/internal/HelpCommandInfo/HelpCommandInfo";
import {MessageEmbed, MessageReaction, User} from "discord.js";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { CollectorFilterFunction, CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";

const PAGE_SIZE = 10;
const LEFT_ARROW_EMOJI = "⬅️";
const RIGHT_ARROW_EMOJI = "➡️";
const TIMEOUT_SECONDS = 30;

// TODO if only one page, don't show buttons or use collector or anything
// TODO show current page number in footer
// TODO don't send message when timeout, just remove page reactions

export abstract class HelpCommand {

    _page = 0;

    createHelpEmbed = (user: User, paginatedCommands: HelpCommandInfo[][], page: number): MessageEmbed => {
        const helpEmbed = new MessageEmbed()
            .setColor("#2A4B82")
            .setThumbnail("https://i.imgur.com/6anH1sI.png")
            .setTitle("Command List")
            .setDescription(`All available commands for <@${user.id}>`);

        paginatedCommands[page].forEach(o =>
            helpEmbed.addField(
                `${o.prefix}${o.command} ${o.arguments.map(a => `[${a}]`).join(" ")}`,
                o.description
            ));

        return helpEmbed;
    }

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
        const permissionLevel = await this.AuthenticationService.getPermissionLevelByDiscordId(command.author.id);
        const output: HelpCommandInfo[] = await this.helpCommandService.getFilteredCommandByAuthTier(permissionLevel);

        // Split help commands into groups of PAGE_SIZE
        const paginated: HelpCommandInfo[][] = [];
        for (let i = 0; i < output.length; i += PAGE_SIZE) {
            paginated.push(output.slice(i, i+PAGE_SIZE));
        }

        let currentPage = 0;
        const helpEmbed = this.createHelpEmbed(command.author, paginated, currentPage);

        await command.reply(helpEmbed).then(async helpMessage => {
            await helpMessage.react(LEFT_ARROW_EMOJI);
            await helpMessage.react(RIGHT_ARROW_EMOJI);   
        
            // Set up reaction collector
            const collector = new MultiMessageCollectorHelper(command);
            const paginateFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
                switch (reaction.emoji.name) {
                    case LEFT_ARROW_EMOJI: {
                        if (currentPage > 0) currentPage -= 1;
                        break;
                    }
                    case RIGHT_ARROW_EMOJI: {
                        if (currentPage < paginated.length - 1) currentPage += 1;
                        break;
                    }
                }
                
                const helpEmbed = this.createHelpEmbed(command.author, paginated, currentPage);
                helpMessage.edit(helpEmbed);
                
                reaction.users.remove(command.author.id);
                return [CollectorHelperExitStatus.WAIT];
            };
            const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;
    
            collector.add(paginateFunc, {
                collectorType: CollectorType.REACTION,
                collectorTarget: helpMessage,
                filter: filterFunc,
                timeout: TIMEOUT_SECONDS * 1000
            }, {
                resetTimerOnWait: true
            });
    
            collector.finally(async () => {
                helpMessage.reactions.removeAll();
                command.reply("Help command timed out");
            });
            collector.start();
        });
    }
}