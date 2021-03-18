import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {ITeamService} from "../../../services/Team/TeamService";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {Team} from "../../../models/db/Team/Team.type";
import {Unicode} from "../../../models/db/Enums/Unicode";
import {Role} from "../../../models/db/Enums/Role";
import {League, LeagueOrdinals} from "../../../models/db/Enums/League";
import {ILeagueService} from "../../../services/League/LeagueService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {EmbedFieldData} from "discord.js";
import {Player} from "../../../models/db/Player/Player.type";
import {IEligibilityService} from "../../../services/Eligibility/EligibilityService";

export abstract class TeamInfoCommand {
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.EligibilityService) es : IEligibilityService;

    @Command("teaminfo :team_name")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("teaminfo", 10),
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Gets some roster info about the specified team",
        documentation: {
            verboseDescription: "Tells you who they players and staff are on a franchise.",
            args: {
                team_name: "The name of the team (case sensitive) that you would like to look up"
            }
        }
    })
    @MLECommand()
    async teamInfo(command: CommandMessage): Promise<void> {
        if(!command.args["team_name"]) {
            await command.reply(await this.des.getGenericEmbed("Please provide a team name!", ""));
            return;
        }
        let team: Team;
        try {
            const team_name = await this.brandingService.toProperCase(command.args.team_name);
            team = await this.teamService.getTeamByName(team_name);
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const roster : Record<League, Array<string>> = (await team.players.init()).getItems().sort((a, b) => {
            return Number(a.role.toString() < b.role.toString()) ? -1 : Number(a.role.toString() === b.role.toString()) ? 0 : 1;
        }).reduce<Record<League,Array<string>>>((r, p) => {
            if(!r.hasOwnProperty(p.league)) {
                r[p.league] = [];
            }
            if(p.role === Role.NONE){
                return r;
            }

            let salString = p.salary.toFixed(1).toString();
            if(salString.length === 3) salString = salString + " ";

            r[p.league].push(`\`${p.role.toString().startsWith("P") ? p.role.toString().slice(6)+" | " : Unicode.BLANK}${salString} | ${p.name}\``);
            return r;
        }, {[League.UNKNOWN]: [], [League.FOUNDATION]: [], [League.ACADEMY]: [], [League.CHAMPION] : [], [League.MASTER]: [], [League.PREMIER] : []});

        const embed = await this.des.getTeamEmbed(team.name, {title: `${team.name} Roster`});

        (Object.entries(roster) as [League,string[]][]).sort(
            ([league1]:[League,string[]],[league2]:[League,string[]]) => LeagueOrdinals.indexOf(league1) - LeagueOrdinals.indexOf(league2)
        ).forEach(([league, players]) => {
            if(players.length){
                embed.addField(league , players.join("\n"));
            }
        });

        await command.reply(embed);

    }
    @Command("teamEligibility :league :team_name")
    @Guard(
        RequestContextGuard,
        RateLimitGuard("teamEligibility", 10),
        AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF),
    )
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Gets detailed information on your roster for a specific league.",
        documentation: {
            verboseDescription: "Displays Salary, Scrim Points, Eligibility Lapse Date, and Slot for all players on your team in a given league",
            args: {
                league: "The name of the league that you would like to look up (FL, AL, etc.)",
                team_name: "Optional parameter, if unspecified, your own team, otherwise the team you are looking up (Sharks, Pandas, etc.)"
            }
        }
    })
    @MLECommand()
    async teamEligibility(command: CommandMessage): Promise <void>{
        if(!command.args["league"]) {
            await command.reply(await this.des.getGenericEmbed("Please provide a league name!", ""));
            return;
        }
        let league: League;
        try {
            league = await this.leagueService.resolveLeague(command.args.league);
            if (league === League.UNKNOWN){
                await command.reply(await this.des.getGenericEmbed("This is not a valid league.", ""));
                return;
            }
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("This is not a valid league.", ""));
            return;
        }
        let team : Team;
        try {
            if(!command.args["team_name"]){
                team = await this.teamService.getTeamByDiscordId(command.author.id);
            }else{
                const team_name = await this.brandingService.toProperCase(command.args.team_name);
                team = await this.teamService.getTeamByName(team_name);
            }
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        let players = await this.playerService.getPlayers({team : team,league: league});

        if (players.length === 0){
            await command.reply(await this.des.getGenericEmbed("There are no players rostered to this team", ""));
            return;
        }

        players = players.sort((a, b) => Number(a.role.toString() < b.role.toString()) ? -1 : Number(a.role.toString() === b.role.toString()) ? 0 : 1);

        const embed = await this.des.getTeamEmbed(team.name);
        embed.setTitle(` ${await this.brandingService.toProperCase(league.toString())} League ${team.name} Eligibility Information`)
            .setDescription(`Date is in MM/DD/YY Format. Ineligibles are listed as ${Unicode.REJECT}.`);
        const embedDatas = await Promise.all(players.map(async (p) => await this.getEligibilityInfos(p)));

        embed.addFields(
            ...embedDatas
        );
        if (players.length % 3 === 1){
            embed.addField(Unicode.BLANK,Unicode.BLANK,true).addField(Unicode.BLANK,Unicode.BLANK,true);
        }
        if (players.length % 3 === 2){
            embed.addField(Unicode.BLANK,Unicode.BLANK,true);
        }

        await command.reply(embed);
    }

    private async getEligibilityInfos(player : Player): Promise<EmbedFieldData>{
        const salary = player.salary.toFixed(1);
        const scrimPoints = await this.es.getScrimPoints(player);
        let lapseDate = await this.es.getLapseDate(player);
        lapseDate = lapseDate === "*Currently Ineligible*" ? Unicode.REJECT : lapseDate;

        const slot = player.role.toString().startsWith("P") ? player.role.toString().slice(6) : "Role Not Specified";
        //TODO: Show Slot usages here. Make sure to modify the things below to reflect that.

        const infoAsString = `
\`Slot:  \` ${slot}
\`Salary:\` ${salary}       
\`Points:\` ${scrimPoints}
\`Until: \` ${lapseDate}
`;
        return {name: player.name,value:infoAsString, inline: true};
    }



}