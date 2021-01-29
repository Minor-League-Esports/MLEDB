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
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { League } from "../../../models/db/Enums/League";

const PAGE_SIZE = 10;
const LEFT_ARROW_EMOJI = "⬅️";
const RIGHT_ARROW_EMOJI = "➡️";
const TIMEOUT_SECONDS = 30;

export abstract class HelpCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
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

        // Show first page of commands
        let currentPage = 0;
        const helpEmbed = await this.createHelpEmbed(command.author, paginated, currentPage);
        const helpMessage = await command.reply(helpEmbed);

        // If less than one page, don't show reactions or create collector
        if (paginated.length > 1) {
            // Set up reaction collector
            const collector = new MultiMessageCollectorHelper(command);
            const paginateFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
                let showNewPage = true;
                switch (reaction.emoji.name) {
                    case LEFT_ARROW_EMOJI: {
                        if (currentPage > 0) currentPage -= 1;
                        else showNewPage = false;
                        break;
                    }
                    case RIGHT_ARROW_EMOJI: {
                        if (currentPage < paginated.length - 1) currentPage += 1;
                        else showNewPage = false;
                        break;
                    }
                    default:
                        return [CollectorHelperExitStatus.WAIT];
                }

                // Only show a new page if we aren't at the beginning or end, prevents unnecessary mesage editing
                if (showNewPage) {
                    const helpEmbed = await this.createHelpEmbed(command.author, paginated, currentPage);
                    helpMessage.edit(helpEmbed);    
                }
                
                reaction.users.remove(command.author.id);
                return [CollectorHelperExitStatus.WAIT];
            };
            const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;
    
            // Add collector to helpMessage
            collector.add(paginateFunc, {
                collectorType: CollectorType.REACTION,
                collectorTarget: helpMessage,
                filter: filterFunc,
                timeout: TIMEOUT_SECONDS * 1000
            }, {
                resetTimerOnWait: true
            });
    
            // When collector times out, remove all reactions
            collector.finally(async () => {
                helpMessage.reactions.removeAll();
            });

            // Add Left/Right reactions
            await helpMessage.react(LEFT_ARROW_EMOJI);
            await helpMessage.react(RIGHT_ARROW_EMOJI);       

            collector.start();
        }
    }

    /**
     * Creates an embed containing one page of commands
     * @param user The user who initiated the help command
     * @param paginatedCommands A 2D array of HelpCommandInfo, where each top level array is a page of commands
     * @param page The current page of commands to show in the embed
     * @returns A help embed.
     */
    createHelpEmbed = async (user: User, paginatedCommands: HelpCommandInfo[][], page: number): Promise<MessageEmbed> => {
        const d = new Date();
        const helpEmbed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN))
            .setThumbnail(await this.brandingService.getLeagueBadge(League.UNKNOWN))
            .setTitle("Command List")
            .setDescription(`All available commands for <@${user.id}>`)
            .setFooter(
                `Page ${page + 1}/${paginatedCommands.length}\n${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US",{timeZone:"America/New_York"})}`
            );

        paginatedCommands[page].forEach(c =>
            helpEmbed.addField(
                `${c.prefix}${c.command} ${c.arguments.map(a => `[${a}]`).join(" ")}`,
                c.description
            ));

        return helpEmbed;
    }
}