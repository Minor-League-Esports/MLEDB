import {Command, Guard, Infos, CommandMessage} from "@typeit/discord";
import {add, differenceInDays, differenceInHours, differenceInMinutes, isWithinInterval} from "date-fns";
import {WaiverQueue} from "../../../jobs/Queues";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {BotPrefixes} from "../../../models/db/Enums/BotPrefixes";
import {League} from "../../../models/db/Enums/League";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IDiscordEmbedService, IEmbedOpts} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {lazyInject} from "../../../services/inversify.config";
import {ILeagueService} from "../../../services/League/LeagueService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {ISeasonService} from "../../../services/Season/SeasonService";
import {ITeamService} from "../../../services/Team/TeamService";
import {TYPES} from "../../../services/types";
import {IWaiverService} from "../../../services/Waiver/WaiverService";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class WaiversCommands {
    @lazyInject(TYPES.BrandingService) bs: IBrandingService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.LeagueService) ls: ILeagueService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.TeamService) ts: ITeamService;
    @lazyInject(TYPES.WaiverService) ws: IWaiverService;
    @lazyInject(TYPES.SeasonService) seasonService: ISeasonService;

    @Command("processWaivers")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Add waivers to the queue.",
        documentation: {
            verboseDescription: "Add a waiver job to the queue. WARNING: Will probably get messy since this is supposed to run at a set interval."
        }
    })
    @MLECommand()
    async processWaivers(): Promise<void> {
        await WaiverQueue.queue.add("waiver", {});
    }

    @Command("clearAllClaims")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Delete all claims from Redis.",
        documentation: {
            verboseDescription: "Delete all claims from redis."
        }
    })
    @MLECommand()
    async clearAllClaims(): Promise<void> {
        await this.ws.deleteAllClaims();
    }

    @Command("getAllClaims")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get a list of all open claims from Redis.",
        documentation: {
            verboseDescription: "Get a list of all open claims from redis."
        }
    })
    @MLECommand()
    async getAllClaims(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }

        const claims = await this.ws.getAllClaims();

        for (const league of [League.FOUNDATION, League.ACADEMY, League.CHAMPION, League.MASTER, League.PREMIER]) {
            const leagueClaims = claims
                .filter(e => e.league === league)
                .sort((a, b) => {
                    if (a.teamName !== b.teamName) {
                        return a.teamName < b.teamName ? -1 : 1;
                    }
                    return b.priority - a.priority;
                });

            const embedOpts: IEmbedOpts = {
                title: `${await this.bs.toProperCase(league)} Waiver Claims`,
                desc: leagueClaims.length ? await this.ws.getClaimsAuthorString(leagueClaims) : "*No claims*",
                league: league,
                includeFooter: false
            };

            await this.dhs.safeDm(command.author, await this.des.getEmbed(embedOpts));
        }
    }

    @Command("getWaivers :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Get a list of all players currently on Waivers, by League.",
        documentation: {
            verboseDescription: "Get a list of all players currently on Waivers, by League.",
            args: {
                league: "A league."
            }
        }
    })
    @MLECommand()
    async getWaivers(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }

        if (!command.args["league"]) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "You must provide a league argument."
                )
            );
            return;
        }

        const league = this.ls.resolveLeague(command.args["league"]);
        if (league === League.UNKNOWN) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    `I couldn't resolve ${command.args["league"]} into a league.`
                )
            );
            return;
        }

        const players = await this.ps.getPlayers({league: league, team: {name: "Waivers"}}, ["team"]);
        players.sort((a,b)=>a.salary-b.salary || a.name<b.name ? -1 : 1);

        await this.dhs.safeDm(
            command.author,
            await this.des.getGenericEmbed(
                `Here is a list of all players on Waivers in ${await this.bs.toProperCase(league)} League.`,
                `${players.map(p => `\`${p.salary.toFixed(1).padStart(4, "0")}\` | \`${p.mleid}\` | ${p.name} | <@${p.discordId}>`).join("\n")}`,
                league
            )
        );
    }

    @Command("getClaimPriorityOrder :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get the list of priority order for the specified league.",
        documentation: {
            verboseDescription: "Get the list of priority order for the specified league.",
            args: {
                league: "A league."
            }
        }
    })
    @MLECommand()
    async getClaimPriorityOrder(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }

        if (!command.args["league"]) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "You must provide a league argument."
                )
            );
            return;
        }

        const league = this.ls.resolveLeague(command.args["league"]);
        if (league === League.UNKNOWN) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    `I couldn't resolve ${command.args["league"]} into a league.`
                )
            );
            return;
        }

        const leagueTeams = await this.ws.getWaiverTeams(league);
        await this.seasonService.getWeek(new Date()) >= 3
            ? leagueTeams.sort(this.ws.sortWaiverTeamsByStandings)
            : leagueTeams.sort(this.ws.sortWaiverTeamsByDraftOrder);
        
        console.log(JSON.stringify(leagueTeams, null, 2));

        await this.dhs.safeDm(
            command.author,
            await this.des.getGenericEmbed(
                `${await this.bs.toProperCase(league)} League Priority Order`,
                `${leagueTeams.map(p => `\`(${p.draftOrder.toString().padStart(2, "0")})\` \`(${p.winPercent.toFixed(3)})\` ${p.teamName}`).join("\n")}`,
                league
            )
        );
    }

    @Command("getclaims")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Get a list of all claims currently made by your team.",
        documentation: {
            verboseDescription: "Get a list of all claims currently made by your team.",
            args: {
                league: "A league."
            }
        }
    })
    @MLECommand()
    async getclaims(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }

        const team = await this.ts.getTeamByDiscordId(command.author.id);
        const claims = (await this.ws.getAllClaims()).filter(e => e.teamName === team.name);
        const [fl, al, cl, ml, pl] = [
            claims.filter(e => e.league === League.FOUNDATION)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League.ACADEMY)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League.CHAMPION)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League.MASTER)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League.PREMIER)     
                .sort((a, b) => b.priority - a.priority)
        ];

        const now = new Date();
        const claimPeriod = await this.ws.getClaimPeriod(now);
        const diffDays = differenceInDays(claimPeriod.end, now);
        const diffHours = differenceInHours(claimPeriod.end, add(now, {days: diffDays}));
        const diffMinutes = differenceInMinutes(claimPeriod.end, add(now, {days: diffDays, hours: diffHours}));

        const strArr = [];
        for (const diff of [[diffDays, `${diffDays} days`], [diffHours, `${diffHours} hours`], [diffMinutes, `${diffMinutes} minutes`]]) {
            if (diff[0] > 0) {
                strArr.push(diff[1]);
            }
        }
        const claimString = isWithinInterval(now, claimPeriod)
            ? `**Claims are currently open.**\nClaims will close in ${strArr.join(", ")}.`
            : "**Claims are currently closed.**";

        const embedOpts: IEmbedOpts = {
            title: `${team.name} Waiver Claims`,
            desc: `
A list of all pending waiver claims for your team.
Each Thursday during the regular season, all Waiver claims are processed.
In reverse standings order, each team gets their highest-priority claim processed, then they move to the end of the order.

When submitting claims, your provided \`priority\` must be unique.
Higher priority values are processed first.

In order to change the priority of an already-submitted claim,
use \`${BotPrefixes.EMILIO}unclaim [mention]\` to cancel the claim, 
then use \`${BotPrefixes.EMILIO}claim [priority] [mention]\` to resubmit.

${claimString}`,
            fields: []
        };
        if (pl.length) {
            embedOpts.fields?.push({
                name: "Premier Claims",
                text: await this.ws.getClaimsString(pl)
            });
        }
        if (ml.length) {
            embedOpts.fields?.push({
                name: "Master Claims",
                text: await this.ws.getClaimsString(ml)
            });
        }
        if (cl.length) {
            embedOpts.fields?.push({
                name: "Champion Claims",
                text: await this.ws.getClaimsString(cl)
            });
        }
        if (al.length) {
            embedOpts.fields?.push({
                name: "Academy Claims",
                text: await this.ws.getClaimsString(al)
            });
        }
        if (fl.length) {
            embedOpts.fields?.push({
                name: "Foundation Claims",
                text: await this.ws.getClaimsString(fl)
            });
        }

        await this.dhs.safeDm(command.author, await this.des.getTeamEmbed(team.name, embedOpts));
    }

    @Command("claim :priority :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Submit a claim for a player on Waivers.",
        documentation: {
            verboseDescription: "Submit a claim for a player on Waivers. Signing the player must be a legal transaction to work.",
            args: {
                priority: "The order in which your claims are processed during Waivers processing. Higher = earlier.",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async claim(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }

        // Parse all the needed args using helper functions
        const [priority, author, claimee] = await Promise.all([
            Number(parseInt(command.args["priority"])),
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!priority || isNaN(priority)) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Claim Failed", "I could not parse your priority argument.")
            );
            return;
        }
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Claim Failed", "You are not a player. How did you become staff?")
            );
            return;
        }
        if (!claimee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Claim Failed", "I couldn't figure out who you're trying to claim.")
            );
            return;
        }

        // Validate the claim
        const errors = await this.ws.validateClaim(claimee, author.team, priority);
        if (errors?.length) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Claim Failed", errors.join("\n"))
            );
            return;
        }

        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: await this.des.getGenericEmbed(
                    "Confirm Claim",
                    `Please confirm that you wish to submit a claim for <@${claimee.discordId}> off of Waivers.`,
                    claimee.league)
            },
            onConfirm: {
                message: await this.des.getGenericEmbed(
                    "Claim Confirmed",
                    `You have submitted a claim for <@${claimee.discordId}> off of Waivers.`,
                    claimee.league
                ),
                callback: async () => {
                    const claim = await this.ws.createClaim(author, claimee, priority);
                    await this.ws.saveClaim(claim);
                }
            },
            onCancel: {
                message: await this.des.getGenericEmbed(
                    "Claim Cancelled",
                    `You have cancelled a claim for <@${claimee.discordId}> off of Waivers.`,
                    claimee.league
                )
            },
            onTimeOut: {
                message: await this.des.getGenericEmbed(
                    "Claim Timed Out",
                    "You took too long to confirm.",
                    claimee.league
                )
            }
        });
    }

    @Command("unclaim :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF)
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Revoke a claim your franchise has made for a player.",
        documentation: {
            verboseDescription: "Revoke a claim your franchise has made for a player.",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async unclaim(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }

        // Parse all the needed args using helper functions
        const [author, claimee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ps.resolvePlayer(command.mentions.users.first() ?? command.args["mention"], ["team"])
        ]);

        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Unclaim Failed", "You are not a player. How did you become staff?.")
            );
            return;
        }
        if (!claimee) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("Unclaim Failed", "I couldn't figure out who you're trying to unclaim.")
            );
            return;
        }

        const claims = (await this.ws.getAllClaims())
            .filter(e => e.teamName === author.team.name)
            .filter(e => e.playerId === claimee.id);
        
        if (claims.length !== 1) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed(
                    "Unclaim Failed",
                    `I couldn't identify the claim from ${author.team.name} on <@${claimee.discordId}>.`,
                    claimee.league
                )
            );
            return;
        }

        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: await this.des.getGenericEmbed(
                    "Unclaim Confirmation",
                    `Please confirm that you wish to revoke your claim on <@${claimee.discordId}>.`,
                    claimee.league
                )
            },
            onConfirm: {
                message: await this.des.getGenericEmbed(
                    "Unclaim Confirmed",
                    `You have revoked your claim on <@${claimee.discordId}>.`,
                    claimee.league
                ),
                callback: async () => {
                    await this.ws.deleteClaim(claims[0]);
                }
            },
            onCancel: {
                message: await this.des.getGenericEmbed(
                    "Unclaim Confirmation",
                    `You still have a claim on <@${claimee.discordId}>.`,
                    claimee.league
                )
            },
            onTimeOut: {
                message: await this.des.getGenericEmbed(
                    "Unclaim Confirmation",
                    "Your revokation timed out.",
                    claimee.league
                )
            }
        });
    }
}
