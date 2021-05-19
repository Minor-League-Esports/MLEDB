import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MessageEmbed } from "discord.js";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { OrgTeam, orgTeamStrings, orgTeamToProperString, stringToOrgTeam } from "../../../models/db/Enums/OrgTeam";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerService} from "../../../services/Player/PlayerService";
import { IPlayerToOrgTeamService } from "../../../services/PlayerToOrgTeam/PlayerToOrgTeamService";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { OrgTeamGuard } from "../../guards/OrgTeamGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MLECommand } from "../../helpers/MLECommand";

export abstract class OrgTeamCommands{
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.PlayerToOrg) pto: IPlayerToOrgTeamService

    @Command("viewOrgTeamMembers :orgTeam")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
        OrgTeamGuard([OrgTeam.AFFILIATE_BROADCASTER, OrgTeam.COMMUNITY, OrgTeam.COORDINATOR, OrgTeam.COUNCIL, OrgTeam.LEADERSHIP, OrgTeam.LEAGUE_OPERATIONS,
            OrgTeam.MARKETING, OrgTeam.MLEDB_ADMIN, OrgTeam.MODERATORS, OrgTeam.PRODUCTION, OrgTeam.SPONSORSHIP, OrgTeam.STATISTICS], false)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "View the members of an org team",
        documentation: {
            verboseDescription: "View the members and admins of an org team.",
            args: {
                orgTeam: "The name of the org team that you would like to look up"
            }
        }
    })
    @MLECommand()
    async viewOrgTeamMembers(command: CommandMessage): Promise<void> {
        const {orgTeam} = command.args;

        if (!orgTeam){
            await this.dhs.safeDm(command.author, "`orgTeam` is missing. Please use format `!viewOrgTeamMembers [orgTeam]`");
        }

        let team: OrgTeam;
        try {
            team = stringToOrgTeam(command.content.split(" ").slice(1).join(" "));
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid org team name!", ""));
            return;
        }

        const allMembers = await this.playerService.getPlayersByOrgTeam(team);
        const admins = await this.playerService.getAdminsByOrgTeam(team);

        const embed = new MessageEmbed()
            .setTitle(orgTeamToProperString(team) + " Members");
        if (allMembers.length > 0){
            if (admins.length > 0){
                embed.addField("Admins", admins.map(e => e.name).sort().join("\n"))
                    .addField("Members", allMembers.filter(m => !admins.includes(m) ).map(e => e.name).sort().join("\n"));
            }
            else{
                embed.addField("Members", allMembers.map(e => e.name).sort().join("\n"));
            }
        }
        else{
            embed.addField("Members", "No members have been added yet!");
        }
        
        await command.reply(embed);

    }

    @Command("addOrgTeamMember :orgTeam :mention")
    @Guard(
        RequestContextGuard,
        OrgTeamGuard([OrgTeam.AFFILIATE_BROADCASTER, OrgTeam.COMMUNITY, OrgTeam.COORDINATOR, OrgTeam.COUNCIL, OrgTeam.LEADERSHIP, OrgTeam.LEAGUE_OPERATIONS,
            OrgTeam.MARKETING, OrgTeam.MLEDB_ADMIN, OrgTeam.MODERATORS, OrgTeam.PRODUCTION, OrgTeam.SPONSORSHIP, OrgTeam.STATISTICS], true)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Add a member to an org team",
        documentation: {
            verboseDescription: "An admin of an org team may add a member to the org team.",
            args: {
                orgTeam: "The name of the org team that you would like to look up",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async addOrgTeamMember(command: CommandMessage): Promise<void> {
        if (!command.args){
            await command.reply("You need to add arguments here. Please use format `!addOrgTeamMember [orgTeam] [mention]`");
            return ;
        }
        if(!command.args["orgTeam"]){
            await this.dhs.safeDm(command.author, "`orgTeam` is missing. Please use format `!addOrgTeamMember [orgTeam] [mention]`");
            return ;

        }
        if(!command.args["mention"]){
            await this.dhs.safeDm(command.author, "`member` is missing. Please use format `!addOrgTeamMember [orgTeam] [mention]`");
            return ;
        }

        let team: OrgTeam;
        const orgTeam : string = command.content.split(" ").slice(1, -1).join(" ");
        try {
            team = stringToOrgTeam(orgTeam);
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid org team name!", ""));
            return;
        }

        const player = await this.playerService.resolvePlayer(command.mentions.users.first() ?? command.content.split(" ").slice(-1).join(""));
        if (!player) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you're trying to mention.")
            );
            return;
        }

        const author = await this.playerService.resolvePlayer(command.author.id);
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you are.")
            );
            return;
        }

        const teamAdmins = await this.playerService.getPlayerOrgTeamAdmins(author);

        if(!teamAdmins.some(t => t == team || t == OrgTeam.MLEDB_ADMIN) ){
            const name = orgTeamToProperString(team);
            await this.dhs.safeDm(command.author, `You are not an admin of ${name}. Only admins can add members to org teams.`);
            return ;
        }
        else{
            await this.pto.createPlayerToOrg({
                orgTeam: team,
                created_by: author.name,
                player: player,
                admin: false
            }).then(async function(){
                await command.reply(`${player.name} has been added to ${orgTeamToProperString(team)}`);
            }, async function(){
                await command.reply("Something has gone wrong. Please confirm you have entered the correct information");
            });
        }
    }

    @Command("removeOrgTeamMember :orgTeam :mention")
    @Guard(
        RequestContextGuard,
        OrgTeamGuard([OrgTeam.AFFILIATE_BROADCASTER, OrgTeam.COMMUNITY, OrgTeam.COORDINATOR, OrgTeam.COUNCIL, OrgTeam.LEADERSHIP, OrgTeam.LEAGUE_OPERATIONS,
            OrgTeam.MARKETING, OrgTeam.MLEDB_ADMIN, OrgTeam.MODERATORS, OrgTeam.PRODUCTION, OrgTeam.SPONSORSHIP, OrgTeam.STATISTICS], true)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Remove a member from an org team",
        documentation: {
            verboseDescription: "An Org team admin may remove a member of their org team.",
            args: {
                orgTeam: "The name of the org team that you would like to look up",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    })
    @MLECommand()
    async removeOrgTeamMember(command: CommandMessage): Promise<void> {
        if (!command.args){
            await command.reply("You need to add arguments here. Please use format `!removeOrgTeamMember [orgTeam] [mention]`");
            return ;
        }
        if(!command.args["orgTeam"]){
            await this.dhs.safeDm(command.author, "`orgTeam` is missing. Please use format `!removeOrgTeamMember [orgTeam] [mention]`");
            return ;

        }
        if(!command.args["mention"]){
            await this.dhs.safeDm(command.author, "`member` is missing. Please use format `!removeOrgTeamMember [orgTeam] [mention]`");
            return ;
        }

        let team: OrgTeam;
        const orgTeam : string = command.content.split(" ").slice(1, -1).join(" ");
        try {
            team = stringToOrgTeam(orgTeam);
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const player = await this.playerService.resolvePlayer(command.mentions.users.first() ?? command.content.split(" ").slice(-1).join(""));
        if (!player) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you're trying to mention.")
            );
            return;
        }

        const author = await this.playerService.resolvePlayer(command.author.id);
        if (!author) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you are.")
            );
            return;
        }

        const teamAdmins = await this.playerService.getPlayerOrgTeamAdmins(author);

        if(!teamAdmins.some(t => t == team || t == OrgTeam.MLEDB_ADMIN)){
            const name = orgTeamToProperString(team);
            await this.dhs.safeDm(command.author, `You are not an admin of ${name}. Only admins can add members to org teams.`);
            return ;
        }
        else{
            const playerToOrg = await this.pto.getPlayerToOrgByPlayerAndOrg(player, team);
            if (playerToOrg){
                await this.pto.deletePlayerToOrg(playerToOrg.id)
                    .then(async function(){
                        await command.reply(`${player.name} has been removed from ${orgTeamToProperString(team)}`);
                    }, async function(){
                        await command.reply("Something has gone wrong. Please confirm you have entered the correct information");
                    });
            } else{
                await command.reply(`${player.name} is not a member of ${orgTeamToProperString(team)}`);
            }
        }
    }

    @Command("viewOrgTeamNames")
    @Guard(
        RequestContextGuard,
        OrgTeamGuard([OrgTeam.AFFILIATE_BROADCASTER, OrgTeam.COMMUNITY, OrgTeam.COORDINATOR, OrgTeam.COUNCIL, OrgTeam.LEADERSHIP, OrgTeam.LEAGUE_OPERATIONS,
            OrgTeam.MARKETING, OrgTeam.MLEDB_ADMIN, OrgTeam.MODERATORS, OrgTeam.PRODUCTION, OrgTeam.SPONSORSHIP, OrgTeam.STATISTICS], false)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "View org team abbreviations",
        documentation: {
            verboseDescription: "View the org teams and all of their valid names to use in org team commands."
        }
    })
    @MLECommand()
    async viewOrgTeamNames(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Org Team Abbreviations");

        orgTeamStrings.forEach(function(strings, team){
            embed.addField(orgTeamToProperString(team), strings.sort().join("\n"));
        });

        await command.reply(embed);
    }
}