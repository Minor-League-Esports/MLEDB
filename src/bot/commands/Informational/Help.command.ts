import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { AuthenticationTier, authenticationTierToString } from "../../../models/db/Enums/AuthenticationTier";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { MLECommand } from "../../helpers/MLECommand";
import { IHelpCommandService } from "../../../services/HelpCommand/HelpCommandService";
import { IAuthenticationService } from "../../../services/Authentication/AuthenticationService";
import { HelpCommandInfo } from "../../../models/internal/HelpCommandInfo/HelpCommandInfo";
import { MessageEmbed, MessageReaction, User } from "discord.js";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import {
    CollectorFilterFunction,
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    CollectorType,
    MultiMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { Unicode } from "../../../models/db/Enums/Unicode";
import { RateLimitGuard } from "../../guards/RateLimitGuard";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { OrgTeam, orgTeamToString } from "../../../models/db/Enums/OrgTeam";

const MAX_PAGE_SIZE = 10;

export abstract class HelpCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.HelpCommandService)
    helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService)
    authenticationService: IAuthenticationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    @Command("help :commandName")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "List commands you have access to or get more detailed information about a command",
        documentation: {
            verboseDescription:
                "Shows a help menu containing your available commands. Results are split into pages based on the category that the commands belong to.\nYou may optionally provide a command name as an argument to get more detailed help for that command.",
            args: {
                commandName: "The command you want to see help for",
            },
        },
    })
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER), RateLimitGuard("help", 1))
    @MLECommand()
    async help(command: CommandMessage): Promise<void> {
        const permissionLevel = await this.authenticationService.getPermissionLevelByDiscordId(command.author.id);
        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        const orgTeams = await this.playerService.getOrgTeams(player);
        const availableCommands: HelpCommandInfo[] =
            await this.helpCommandService.getFilteredCommandByAuthTierAndOrgTeams(permissionLevel, orgTeams);

        if (command.args["commandName"]) {
            this.helpVerbose(command, availableCommands);
            return;
        }

        const ph = new PaginationHelper(command.author, availableCommands);

        // // If less than one page, don't show reactions or create collector
        // let showControls = true;
        // if (paginatedCommands.length === 1 && paginatedCommands[0].pages.length === 1) {
        //     showControls = false;
        // }

        if (command.channel.type === "dm") {
            const helpEmbeds = await ph.getAllPages();
            for (const embed of helpEmbeds) {
                await command.reply(embed);
            }
        }

        const helpMessage = await command.reply(await ph.getFirstPage());

        // Set up reaction collector
        const collector = new MultiMessageCollectorHelper(command);
        const paginateFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            reaction.users.remove(command.author.id);

            const embed = await ph.changePage(reaction.emoji.name);
            if (embed) helpMessage.edit(embed);

            return [CollectorHelperExitStatus.WAIT];
        };
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        // Add collector to helpMessage
        collector.add(
            paginateFunc,
            {
                collectorType: CollectorType.REACTION,
                collectorTarget: helpMessage,
                filter: filterFunc,
                timeout: 30 * 1000, // 30 seconds
            },
            {
                resetTimerOnWait: true,
            }
        );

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
        helpEmbed.addField(
            "Usage",
            `\`!${commandInfo.command}${commandInfo.arguments.map(arg => ` [${arg}]`).join("")}\``
        );

        if (commandInfo.documentation.args) {
            if (Object.keys(commandInfo.documentation.args).length) {
                helpEmbed.addField(Unicode.BLANK, "**Arguments**");
                Object.keys(commandInfo.documentation.args).forEach(arg =>
                    helpEmbed.addField(`\`[${arg}]\``, commandInfo.documentation.args[arg])
                );
            }
        }

        await command.reply(helpEmbed);
    }
}

type HelpCommandCategory = {
    category: AuthenticationTier | OrgTeam;
    categoryType: typeof AuthenticationTier | typeof OrgTeam;
    pages: HelpCommandInfo[][];
};

class PaginationHelper {
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    private _paginatedCommands: HelpCommandCategory[];

    private _author: User;
    private _currentCategory: number;
    private _currentCategoryPage: number;

    constructor(author: User, commands: HelpCommandInfo[]) {
        this._author = author;

        // Set up empty array to paginate commands in
        const numAuthTiers = Object.keys(AuthenticationTier).filter(at => !isNaN(Number.parseInt(at))).length;
        const commandsByAuthTier: HelpCommandCategory[] = Array.from({ length: numAuthTiers }, (x, i) => ({
            category: i,
            categoryType: AuthenticationTier,
            pages: [],
        }));
        const numOrgTeams = Object.keys(OrgTeam).filter(at => !isNaN(Number.parseInt(at))).length;
        const commandsByOrgTeam: HelpCommandCategory[] = Array.from({ length: numOrgTeams }, (x, i) => ({
            category: i,
            categoryType: OrgTeam,
            pages: [],
        }));

        // Filter commands by "category" (authTier/orgTeam)
        commands.forEach(c => {
            this._placeCommand(c, commandsByAuthTier, commandsByOrgTeam);
        });

        const allCategories = this._mergePaginatedCommands(commandsByAuthTier, commandsByOrgTeam);

        // Now, commandsByAuthTier looks like this
        /**
         *  [
         *      { categoryType: AuthenticationTier, category: 0, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 1, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 2, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 3, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 4, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 5, commands: [ [...], [...], [...] ] },
         *      { categoryType: OrgTeam, category: 4, commands: [ [...], [...], [...] ] },
         *      { categoryType: OrgTeam, category: 8, commands: [ [...], [...], [...] ] },
         *      { categoryType: OrgTeam, category: 2, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 5, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 6, commands: [ [...], [...], [...] ] },
         *      { categoryType: AuthenticationTier, category: 7, commands: [ [...], [...], [...] ] }
         *  ]
         */
        // The 2D arrays are all of the commands that the user has from that authTier/orgTeam, split into pages of PAGE_SIZE

        // Filter out empty categories
        this._paginatedCommands = allCategories.filter(hcc => hcc.pages.length !== 0);

        // Show first page of commands
        this._currentCategory = 0;
        this._currentCategoryPage = 0;
    }

    getAllPages = async (): Promise<MessageEmbed[]> => {
        const embeds: MessageEmbed[] = [];
        // If in a DM, using pagination emojis won't work. So we just send all pages, each in a different embed.
        for (let category = 0; category < this._paginatedCommands.length; category++) {
            const pages = this._paginatedCommands[category].pages;
            for (let page = 0; page < pages.length; page++) {
                const helpEmbed = await this._createHelpEmbed(category, page);
                embeds.push(helpEmbed);
            }
        }
        return embeds;
    };

    /**
     * Determines information for the next page to show based on the current page and the given reaction.
     * @param reaction The reaction input by the user
     * @param paginatedCommandsByAuthTier The 3D array of paginated commands
     * @param currentCategory The current authentication tier used to index paginatedCommandsByAuthTier
     * @param currentCategoryPage The current page of commands within an authentication tier
     * @returns The new authentication tier and page within that authentication tier to show to the user, or false if we should not show a new page.
     */
    changePage = (reaction: string): Promise<MessageEmbed> | null => {
        const pagesInCurrentAuthTier = this._paginatedCommands[this._currentCategory].pages.length;

        switch (reaction) {
            case Unicode.ARROW_LEFT: {
                // If we aren't at the very first page, check how to go down a page
                if (this._currentCategory > 0 || this._currentCategoryPage > 0) {
                    // If not at the very first page for this auth tier, just go down a page
                    if (this._currentCategoryPage > 0) {
                        this._currentCategoryPage--;
                    }
                    // Otherwise, if we aren't at the user's very first auth tier, go to the last page of the next auth tier down that contains commands
                    else if (this._currentCategory > 0) {
                        this._currentCategory--;
                        this._currentCategoryPage = this._paginatedCommands[this._currentCategory].pages.length - 1;
                    }
                }
                // Else we are at the very first page, don't show a new page
                else return null;
                break;
            }
            case Unicode.ARROW_RIGHT: {
                // If we aren't at the very last page, check how to go up a page
                if (
                    this._currentCategory < this._paginatedCommands.length - 1 ||
                    this._currentCategoryPage < pagesInCurrentAuthTier - 1
                ) {
                    // If not at the end of the pages for this auth tier, just go up a page
                    if (this._currentCategoryPage < pagesInCurrentAuthTier - 1) {
                        this._currentCategoryPage++;
                    }
                    // Otherwise, if we aren't at the end of all auth tiers, go to the first page in the next auth tier that contains commands
                    else if (this._currentCategory < this._paginatedCommands.length - 1) {
                        this._currentCategory++;
                        this._currentCategoryPage = 0;
                    }
                }
                // Else we are at the very end, don't go to a new page
                else return null;
                break;
            }
            case Unicode.REWIND: {
                // If we aren't at the first auth tier page, find next earlier auth tier page and set page to 0
                if (this._currentCategory > 0) {
                    this._currentCategory--;
                    this._currentCategoryPage = 0;
                } else return null;
                break;
            }
            case Unicode.FAST_FORWARD: {
                if (this._currentCategory < this._paginatedCommands.length - 1) {
                    this._currentCategory++;
                    this._currentCategoryPage = 0;
                } else return null;
                break;
            }
            default:
                return null;
        }

        return this._createHelpEmbed(this._currentCategory, this._currentCategoryPage);
    };

    getFirstPage = (): Promise<MessageEmbed> => {
        return this._createHelpEmbed(0, 0);
    };

    private _createHelpEmbed = async (category: number, categoryPage: number): Promise<MessageEmbed> => {
        const hcc = this._paginatedCommands[category];

        const commands = hcc.pages[categoryPage];
        const authTierNumPages = hcc.pages.length;
        const categoryStr =
            hcc.categoryType === AuthenticationTier
                ? authenticationTierToString(hcc.category as AuthenticationTier)
                : orgTeamToString(hcc.category as OrgTeam);

        const helpEmbed = await this.des.getGenericEmbed(
            "Command List",
            `Available commands for <@${this._author.id}>\n
            **Category**: ${categoryStr} (${category + 1}/${this._paginatedCommands.length})
            **Category Page**: ${categoryPage + 1}/${authTierNumPages}`
        );

        // Sort commands alphabetically
        commands.sort((c1, c2) => {
            if (c1.command < c2.command) return -1;
            else if (c1.command > c2.command) return 1;
            else return 0;
        });

        for (const c of commands) {
            helpEmbed.addField(
                `\`${c.prefix}${c.command}${c.arguments.length ? " " : ""}${c.arguments
                    .map(a => `[${a}]`)
                    .join(" ")}\``,
                c.description
            );
        }

        // Show control descriptions
        if (true) {
            helpEmbed.addField(
                Unicode.ZERO_WIDTH_SPACE,
                `${Unicode.REWIND} ${Unicode.FAST_FORWARD} Change Categories
                ${Unicode.ARROW_LEFT} ${Unicode.ARROW_RIGHT} Change Pages`
            );
        }

        return helpEmbed;
    };

    private _placeCommand = (
        command: HelpCommandInfo,
        paginatedCommandsByAuthTier: HelpCommandCategory[],
        paginatedCommandsByOrgTeam: HelpCommandCategory[]
    ): void => {
        let pages: HelpCommandInfo[][];
        if (command.orgTeams.length) {
            const leastOrgTeam = Math.min(...command.orgTeams);
            const hcc = paginatedCommandsByOrgTeam.find(
                hcc => hcc.categoryType === OrgTeam && hcc.category === leastOrgTeam
            );
            if (!hcc) return;
            else pages = hcc.pages;
        } else {
            const hcc = paginatedCommandsByAuthTier.find(
                hcc => hcc.categoryType === AuthenticationTier && hcc.category === command.authTier
            );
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
    };

    private _mergePaginatedCommands = (
        commandsByAuthTier: HelpCommandCategory[],
        commandsByOrgTeam: HelpCommandCategory[]
    ): HelpCommandCategory[] => {
        const paginatedCommands: HelpCommandCategory[] = [...commandsByAuthTier];

        let insertIndex = paginatedCommands.findIndex(hcc => hcc.category === AuthenticationTier.PLAYER);
        if (insertIndex === -1) insertIndex = 0;
        paginatedCommands.splice(insertIndex, 0, ...commandsByOrgTeam);
        return paginatedCommands;
    };
}
