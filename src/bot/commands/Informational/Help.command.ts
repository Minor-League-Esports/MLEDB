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
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { OrgTeam, orgTeamToString } from "../../../models/db/Enums/OrgTeam";

const MAX_PAGE_SIZE = 10;

export abstract class HelpCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.HelpCommandService) helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService) authenticationService: IAuthenticationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    @Command("help :commandName")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "List commands you have access to or get more detailed information about a command",
        documentation: {
            verboseDescription: "Shows a help menu containing your available commands. Results are split into pages based on the category that the commands belong to.\nYou may optionally provide a command name as an argument to get more detailed help for that command.",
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

        // Set up empty array to paginate commands in
        const numAuthTiers = Object.keys(AuthenticationTier).filter(at => !isNaN(Number.parseInt(at))).length;
        const commandsByAuthTier: HelpCommandCategory[] = Array.from({ length: numAuthTiers }, (x, i) => ({ category: i, categoryType: AuthenticationTier, pages: [] }));
        const numOrgTeams = Object.keys(OrgTeam).filter(at => !isNaN(Number.parseInt(at))).length;
        const commandsByOrgTeam: HelpCommandCategory[] = Array.from({ length: numOrgTeams }, (x, i) => ({ category: i, categoryType: OrgTeam, pages: [] }));

        // Filter commands by auth tier
        availableCommands.forEach(c => {
            this.placeCommand(c, commandsByAuthTier, commandsByOrgTeam);
        });

        const paginatedCommands = this.mergePaginatedCommands(commandsByAuthTier, commandsByOrgTeam);
        
        // Print for debugging
        console.log(paginatedCommands.length);
        for (const hcc of paginatedCommands) {
            console.log(hcc.categoryType[hcc.category]);
            console.log(hcc.pages.map(page => page.map(c => c.command).join(", ")).join("\n"));
        }
        
        // TODO update the below for new data structure
        // Now, commandsByAuthTier looks like this
        /**
         *  [
         *      0: [ [...], [...], [...]        ]
         *      1: [ [...], [...]               ]
         *      2: [ [...], [...], [...]        ]
         *      3: [ [...]                      ]
         *      4: [ [...], [...], [...], [...] ]
         *      5: [ [...], [...], [...]        ]
         *      6: [ [...], [...]               ]
         *      7: [ [...], [...]               ]
         *  ]
         */
        // Where 0-7 are array indices and represent the values of each authTier
        // The 2D array at each auth tier is all of the commands that the user has from that command, split into pages of PAGE_SIZE

        // If in a DM, using pagination emojis won't work. So we just send all pages, each in a different embed.
        if (command.channel.type === "dm") {
            for (let category = 0; category < paginatedCommands.length; category++) {
                const pages = paginatedCommands[category].pages;
                for (let p = 0; p < pages.length; p++) {
                    const helpEmbed = await this.createHelpEmbed(command.author, paginatedCommands, category, p, true);
                    await command.reply(helpEmbed);
                }
            }
            return;
        }

        // If less than one page, don't show reactions or create collector
        let showControls = true;
        if (paginatedCommands.length === 1 && paginatedCommands[0].pages.length === 1) {
            showControls = false;
        }

        // Show first page of commands
        let currentAuthTier = 0;
        let currentAuthTierPage = 0;

        const helpEmbed = await this.createHelpEmbed(
            command.author,
            paginatedCommands,
            currentAuthTier,
            currentAuthTierPage,
            showControls
        );
        const helpMessage = await command.reply(helpEmbed);

        // Set up reaction collector
        const collector = new MultiMessageCollectorHelper(command);
        const paginateFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {

            const pageInfo = this.changePage(
                reaction.emoji.name,
                paginatedCommands,
                currentAuthTier,
                currentAuthTierPage,
            );

            // Only show a new page if we aren't at the beginning or end, prevents unnecessary mesage editing
            if (pageInfo) {
                
                ({ currentAuthTier, currentAuthTierPage } = pageInfo);
                
                const helpEmbed = await this.createHelpEmbed(
                    command.author,
                    paginatedCommands,
                    currentAuthTier,
                    currentAuthTierPage,
                    true
                );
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
            timeout: 30 * 1000 // 30 seconds
        }, {
            resetTimerOnWait: true
        });

        // When collector times out, remove all reactions and edit embed to not show commands
        collector.finally(async () => {
            helpMessage.reactions.removeAll();
            helpMessage.edit(await this.des.getGenericEmbed("Command List", `Command timed out.`));
        });

        // Add Left/Right reactions
        await helpMessage.react(Unicode.REWIND);
        await helpMessage.react(Unicode.ARROW_LEFT);
        await helpMessage.react(Unicode.ARROW_RIGHT);
        await helpMessage.react(Unicode.FAST_FORWARD);

        collector.start();
    }

    /**
     * Creates an embed containing one page of commands
     * @param user The user who initiated the help command
     * @param paginatedCommands A 2D array of HelpCommandInfo, where each top level array is a page of commands
     * @param overallPageNum The current page of commands to show in the embed
     * @returns A help embed.
     */
    createHelpEmbed = async (user: User, paginatedCommandsByCategory: HelpCommandCategory[], categoryIndex: number, categoryPageIndex: number, showControls?: boolean): Promise<MessageEmbed> => {
        const hcc = paginatedCommandsByCategory[categoryIndex];

        const commands = hcc.pages[categoryPageIndex];
        const authTierNumPages = hcc.pages.length;
        const categoryStr = hcc.categoryType === AuthenticationTier
            ? authenticationTierToString(hcc.category as AuthenticationTier)
            : orgTeamToString(hcc.category as OrgTeam);

        const helpEmbed = await this.des.getGenericEmbed(
            "Command List",
            `Available commands for <@${user.id}>\n
            **Category**: ${categoryStr}
            **Category Page**: ${categoryPageIndex + 1}/${authTierNumPages}`
        );

        // Sort commands alphabetically
        commands.sort((c1, c2) => Number(c1.command < c2.command));
        
        for (const c of commands) {
            helpEmbed.addField(
                `\`${c.prefix}${c.command}${c.arguments.length ? " " : ""}${c.arguments.map(a => `[${a}]`).join(" ")}\``,
                c.description
            );
        }

        // Show control descriptions
        if (showControls) {
            helpEmbed.addField(Unicode.ZERO_WIDTH_SPACE,
                `${Unicode.REWIND} ${Unicode.FAST_FORWARD} Change Categories
                ${Unicode.ARROW_LEFT} ${Unicode.ARROW_RIGHT} Change Pages`);
        }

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

        const helpEmbed = await this.des.getGenericEmbed(
            `\`!${commandInfo.command}\` Help`,
            commandInfo.documentation.verboseDescription ?? commandInfo.description
        );
        helpEmbed.addField("Usage", `\`!${commandInfo.command}${commandInfo.arguments.map(arg => ` [${arg}]`).join("")}\``)
        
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

    /**
     * Determines information for the next page to show based on the current page and the given reaction.
     * @param reaction The reaction input by the user
     * @param paginatedCommandsByAuthTier The 3D array of paginated commands
     * @param currentCategory The current authentication tier used to index paginatedCommandsByAuthTier
     * @param currentCategoryPage The current page of commands within an authentication tier
     * @returns The new authentication tier and page within that authentication tier to show to the user, or false if we should not show a new page.
     */
    changePage = (reaction: string, paginatedCommandsByCategory: HelpCommandCategory[], currentCategory: AuthenticationTier, currentCategoryPage: number): PageInfo | false => {
        const pagesInCurrentAuthTier = paginatedCommandsByCategory[currentCategory].pages.length;

    //     console.log(`reaction: ${reaction}
    // currentAuthTier: ${currentCategory}
    // currentAuthTierPage: ${currentCategoryPage}`);

        switch (reaction) {
            case Unicode.ARROW_LEFT: {
                // If we aren't at the very first page, check how to go down a page
                if (currentCategory > 0 || currentCategoryPage > 0) {
                    // If not at the very first page for this auth tier, just go down a page
                    if (currentCategoryPage > 0) {
                        currentCategoryPage--;
                    }
                    // Otherwise, if we aren't at the user's very first auth tier, go to the last page of the next auth tier down that contains commands
                    else if (currentCategory > 0) {
                        currentCategory--;
                        while (paginatedCommandsByCategory[currentCategory].pages.length === 0) currentCategory--;
                        currentCategoryPage = paginatedCommandsByCategory[currentCategory].pages.length - 1;
                    }
                }
                // Else we are at the very first page, don't show a new page
                else return false;
                break;
            }
            case Unicode.ARROW_RIGHT: {
                // If we aren't at the very last page, check how to go up a page
                if (currentCategory < paginatedCommandsByCategory.length - 1 || currentCategoryPage < pagesInCurrentAuthTier - 1) {
                    // If not at the end of the pages for this auth tier, just go up a page
                    if (currentCategoryPage < pagesInCurrentAuthTier - 1) {
                        currentCategoryPage++;
                    }
                    // Otherwise, if we aren't at the end of all auth tiers, go to the first page in the next auth tier that contains commands
                    else if (currentCategory < paginatedCommandsByCategory.length - 1) {
                        currentCategory++;
                        while (paginatedCommandsByCategory[currentCategory].pages.length === 0) currentCategory++;
                        currentCategoryPage = 0;
                    }
                }
                // Else we are at the very end, don't go to a new page
                else return false;
                break;
            }
            case Unicode.REWIND: {
                // If we aren't at the first auth tier page, find next earlier auth tier page and set page to 0
                if (currentCategory > 0) {
                    currentCategory--;
                    while (paginatedCommandsByCategory[currentCategory].pages.length === 0) currentCategory--;
                    currentCategoryPage = 0;
                }
                else return false;
                break;
            }
            case Unicode.FAST_FORWARD: {
                if (currentCategory < paginatedCommandsByCategory.length - 1) {
                    currentCategory++;
                    while (paginatedCommandsByCategory[currentCategory].pages.length === 0) currentCategory++;
                    currentCategoryPage = 0;
                }
                else false;
                break;
            }
            default:
                return false;
        }

        console.log(`NEXT
    currentAuthTier: ${currentCategory}
    currentAuthTierPage: ${currentCategoryPage}`);    

        return {
            currentAuthTier: currentCategory,
            currentAuthTierPage: currentCategoryPage
        };
    };

    placeCommand = (command: HelpCommandInfo, paginatedCommandsByAuthTier: HelpCommandCategory[], paginatedCommandsByOrgTeam: HelpCommandCategory[]): void => {
        let pages: HelpCommandInfo[][];
        if (command.orgTeams.length) {
            const leastOrgTeam = Math.min(...command.orgTeams);
            const hcc = paginatedCommandsByOrgTeam.find((hcc) => hcc.categoryType === OrgTeam && hcc.category === leastOrgTeam);
            if (!hcc) return;
            else pages = hcc.pages;
        } else {
            const hcc = paginatedCommandsByAuthTier.find((hcc) => hcc.categoryType === AuthenticationTier && hcc.category === command.authTier);
            if (!hcc) return;
            else pages = hcc.pages;
        }

        if (!pages.length) pages.push([]);

        for (let p = 0; p < pages.length; p++) {

            // If page has space, add command to page
            if (pages[p].length < MAX_PAGE_SIZE) {
                pages[p].push(command);
            }

            // Otherwise, if page is full
            else {
                // If we're at the last page, add a new page and continue
                if (p === pages.length - 1) pages.push([]);
                // Continue to next page
                continue;
            }

        }
    }

    mergePaginatedCommands = (commandsByAuthTier: HelpCommandCategory[], commandsByOrgTeam: HelpCommandCategory[]): HelpCommandCategory[] => {
        const paginatedCommands: HelpCommandCategory[] = [...commandsByAuthTier];
        
        let insertIndex = paginatedCommands.findIndex(hcc => hcc.category === AuthenticationTier.PLAYER);
        if (insertIndex === -1) insertIndex = 0;
        paginatedCommands.splice(insertIndex, 0, ...commandsByOrgTeam);
        return paginatedCommands;
    }
}

type PageInfo = {
    currentAuthTier: AuthenticationTier,
    currentAuthTierPage: number
}

type HelpCommandCategory = {
    category: AuthenticationTier | OrgTeam,
    categoryType: typeof AuthenticationTier | typeof OrgTeam,
    pages: HelpCommandInfo[][]
}