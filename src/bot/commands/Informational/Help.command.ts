import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier, authenticationTierToString} from "../../../models/db/Enums/AuthenticationTier";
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
import { Unicode } from "../../../models/db/Enums/Unicode";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {IPlayerService} from "../../../services/Player/PlayerService";
import { Enum } from "@mikro-orm/core";

export abstract class HelpCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.HelpCommandService) helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService) authenticationService: IAuthenticationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("help :commandName")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Show command help",
        documentation: {
            verboseDescription: "Shows a help menu containing your available commands.\nYou may optionally provide a command name as an argument to get more detailed help for that command.",
            args: {
                commandName: "The command you want to see help for"
            }
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("help", 1)
    )
    @MLECommand()
    async help(command: CommandMessage): Promise<void> {
        const permissionLevel = await this.authenticationService.getPermissionLevelByDiscordId(command.author.id);
        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        const orgTeams = await this.playerService.getOrgTeams(player);
        const availableCommands: HelpCommandInfo[] = await this.helpCommandService.getFilteredCommandByAuthTierAndOrgTeams(permissionLevel, orgTeams);

        if (command.args["commandName"]) {
            this.helpVerbose(command, availableCommands);
            return;
        }

        const PAGE_SIZE = 10;

        const numAuthTiers = Object.keys(AuthenticationTier).filter(at => !isNaN(Number.parseInt(at))).length;
        const commandsByAuthTier: HelpCommandInfo[][][] = Array.apply(null, Array(numAuthTiers)).map(() => [[]]);
        console.log(commandsByAuthTier);

        // Filter commands by auth tier
        availableCommands.forEach(c => {
            let pages = commandsByAuthTier[c.authTier];
            for (let p = 0; p < pages.length; p++) {

                // If page has space, add command to page
                if (pages[p].length < PAGE_SIZE) {
                    console.log(`Adding command ${c.command} to authTier=${c.authTier}, pag${p}`);
                    pages[p].push(c);
                }

                // Otherwise, if page is full
                else {
                    // If we're at the last page, add a new page and continue
                    if (p === pages.length - 1) pages.push([]);
                    // Continue to next page
                    continue;
                }

            }
        });

        commandsByAuthTier.forEach((pages, p) => {
            console.log(p, pages.map(page => page.length));
        });

        
        console.log("=================================");
        console.log("=================================");
        console.log("=================================");

        // const commandsByAuthTier: { [key in AuthenticationTier]?: HelpCommandInfo[] } = {};
        // for (const helpCommandInfo of availableCommands) {
        //     const authTier = helpCommandInfo.authTier;
        //     if (commandsByAuthTier[authTier]) commandsByAuthTier[authTier]?.push(helpCommandInfo);
        //     else commandsByAuthTier[authTier] = [];
        // }

        // // Split help commands into groups of PAGE_SIZE
        // const PAGE_SIZE = 10;
        // for (let i = 0; i < availableCommands.length; i += PAGE_SIZE) {
        //     paginated.push(availableCommands.slice(i, i+PAGE_SIZE));
        // }

        // If in a DM, using pagination emojis won't work. So we just send all pages, each in a different embed.
        // if (command.channel.type === "dm") {
        //     for (let i = 0; i < Object.keys(commandsByAuthTier).length; i++) {
        //         const authTier = Number.parseInt(commandsByAuthTier[i]) as AuthenticationTier;
        //         const commands = commandsByAuthTier[authTier]
        //         if (commands.length)
        //             await command.reply(await this.createHelpEmbed(command.author, commandsByAuthTier[authTier], authTier, Object.keys(commandsByAuthTier).length))
        //     }
        //     return;
        // }


        // Show first page of commands
        let currentPage = 0;

        const helpEmbed = await this.createHelpEmbed(command.author, AuthenticationTier.ADMIN, [], currentPage, 0);
        const helpMessage = await command.reply(helpEmbed);

        // If less than one page, don't show reactions or create collector
        // if (commandsByAuthTier.length === 1) {
        //     return;
        // }

        // Set up reaction collector
        const collector = new MultiMessageCollectorHelper(command);
        const paginateFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            let showNewPage = true;
            switch (reaction.emoji.name) {
                case "⬅️": {
                    if (currentPage > 0) currentPage -= 1;
                    else showNewPage = false;
                    break;
                }
                case "➡️": {
                    if (currentPage < 0 - 1) currentPage += 1;
                    else showNewPage = false;
                    break;
                }
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }

            // Only show a new page if we aren't at the beginning or end, prevents unnecessary mesage editing
            if (showNewPage) {
                helpMessage.edit(await this.createHelpEmbed(command.author, AuthenticationTier.ADMIN, [], currentPage, 0));    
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
            timeout: 30 * 1000 // 30 seconds
        }, {
            resetTimerOnWait: true
        });

        // When collector times out, remove all reactions
        collector.finally(async () => {
            helpMessage.reactions.removeAll();
        });

        // Add Left/Right reactions
        await helpMessage.react("⬅️");
        await helpMessage.react("➡️");       

        collector.start();
    }

    /**
     * Creates an embed containing one page of commands
     * @param user The user who initiated the help command
     * @param paginatedCommands A 2D array of HelpCommandInfo, where each top level array is a page of commands
     * @param page The current page of commands to show in the embed
     * @returns A help embed.
     */
    createHelpEmbed = async (user: User, authTier: AuthenticationTier, commands: HelpCommandInfo[], page: number, totalPages: number): Promise<MessageEmbed> => {
        const d = new Date();
        const helpEmbed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN))
            .setThumbnail(await this.brandingService.getLeagueBadge(League.UNKNOWN))
            .setTitle(`${authenticationTierToString(authTier)} Command List`)
            .setDescription(`All available commands for <@${user.id}>`)
            .setFooter(
                `Page ${page}/${totalPages}\n${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US",{timeZone:"America/New_York"})}`
            );

        // Sort commands alphabetically
        commands.sort((c1, c2) => Number(c1.command < c2.command));
        
        commands.forEach(c =>
            helpEmbed.addField(
                `${c.prefix}${c.command} ${c.arguments.map(a => `[${a}]`).join(" ")}`,
                c.description
            ));

        return helpEmbed;
    }

    async helpVerbose(command: CommandMessage, availableCommands: HelpCommandInfo[]): Promise<void> {
        const input = command.args["commandName"];
        const commandInfo = availableCommands.find(c => c.command.toUpperCase() === input.toUpperCase());
        if (!commandInfo) {
            await command.reply(`Sorry, I couldn't find the command ${input}`);
            return;
        }
        if (!commandInfo.documentation) {
            await command.reply(`\`!${commandInfo.command}\`: ${commandInfo.description}`);
            return;
        }

        const helpEmbed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League.UNKNOWN))
            .setThumbnail(await this.brandingService.getLeagueBadge(League.UNKNOWN))
            .setTitle(`\`!${commandInfo.command}\` Help`)
            .setDescription(commandInfo.documentation.verboseDescription ?? commandInfo.description)
            .addField("Usage", `\`!${commandInfo.command}${commandInfo.arguments.map(arg => ` [${arg}]`).join("")}\``)
            .setFooter(`${await this.brandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US",{timeZone:"America/New_York"})}`);
        
        if (commandInfo.documentation.args) {
            if (Object.keys(commandInfo.documentation.args).length) {
                helpEmbed.addField(Unicode.BLANK, "**Arguments**");
                Object.keys(commandInfo.documentation.args).forEach(
                    arg => helpEmbed.addField(`\`[${arg}]\``, commandInfo.documentation.args[arg])
                );
            }
        }

        await command.reply(helpEmbed);
    }
}