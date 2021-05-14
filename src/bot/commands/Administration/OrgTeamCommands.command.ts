import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MessageEmbed } from "discord.js";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { OrgTeam, orgTeamToProperString, stringToOrgTeam } from "../../../models/db/Enums/OrgTeam";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerService} from "../../../services/Player/PlayerService";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { OrgTeamGuard } from "../../guards/OrgTeamGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MLECommand } from "../../helpers/MLECommand";

export abstract class OrgTeamCommands{
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("viewOrgTeamMembers :orgTeam")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
        OrgTeamGuard([OrgTeam.AFFILIATE_BROADCASTER, OrgTeam.COMMUNITY, OrgTeam.COORDINATOR, OrgTeam.COUNCIL, OrgTeam.LEADERSHIP, OrgTeam.LEAGUE_OPERATIONS,
            OrgTeam.MARKETING, OrgTeam.MLEDB_ADMIN, OrgTeam.MODERATORS, OrgTeam.PRODUCTION, OrgTeam.SPONSORSHIP, OrgTeam.STATISTICS], false)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "View the admins and members of an org team",
        documentation: {
            verboseDescription: "Read the value of a row in the `config` table with a given key. This table in used to control behavior across the application (EMILIO, EMILIA, website, etc).",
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
            team = stringToOrgTeam(orgTeam);
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const allMembers = await this.playerService.getPlayersByOrgTeam(team);

        const embed = new MessageEmbed()
            .setTitle(orgTeamToProperString(team) + " Members.");
        if (allMembers.length > 0){
            embed.addField("Members", allMembers.map(e => e.name).sort().join("\n"));
        }
        else{
            embed.addField("Members", "No members have been added yet!");
        }
        
        await command.reply(embed);

    }

    @Command("addOrgTeamMembers :orgTeam :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
        OrgTeamGuard([OrgTeam.AFFILIATE_BROADCASTER, OrgTeam.COMMUNITY, OrgTeam.COORDINATOR, OrgTeam.COUNCIL, OrgTeam.LEADERSHIP, OrgTeam.LEAGUE_OPERATIONS,
            OrgTeam.MARKETING, OrgTeam.MLEDB_ADMIN, OrgTeam.MODERATORS, OrgTeam.PRODUCTION, OrgTeam.SPONSORSHIP, OrgTeam.STATISTICS], true)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "View the admins and members of an org team",
        documentation: {
            verboseDescription: "Read the value of a row in the `config` table with a given key. This table in used to control behavior across the application (EMILIO, EMILIA, website, etc).",
            args: {
                orgTeam: "The name of the org team that you would like to look up"
            }
        }
    })
    @MLECommand()
    async addOrgTeamMember(command: CommandMessage): Promise<void> {
        console.log("Add Member");
        if (!command.args){
            await command.reply("You need to add arguments here. Please use format `!addOrgTeamMember [orgTeam] [mention]`");
            return ;
        }
        if(!command.args["orgTeam"]){
            await this.dhs.safeDm(command.author, "`orgTeam` is missing. Please use format `!viewOrgTeamMembers [orgTeam]`");
            return ;

        }
        if(!command.args["mention"]){
            await this.dhs.safeDm(command.author, "`member` is missing. Please use format `!viewOrgTeamMembers [orgTeam]`");
            return ;
        }

        let team: OrgTeam;
        const orgTeam : string = command.args["orgTeam"];
        try {
            team = stringToOrgTeam(orgTeam);
        } catch(e) {
            await command.reply(await this.des.getGenericEmbed("Please provide a valid team name!", ""));
            return;
        }

        const player = await this.playerService.resolvePlayer(command.mentions.users.first() ?? command.args["mention"]);
        if (!player) {
            await this.dhs.safeDm(
                command.author,
                await this.des.getGenericEmbed("I couldn't figure out who you're trying to mention.")
            );
            return;
        }

        const teamAdmins = await this.playerService.getPlayerOrgTeamAdmins(player);

        if(!teamAdmins.some(t => t == team)){
            const name = orgTeamToProperString(team);
            await this.dhs.safeDm(command.author, `You are not an admin of ${name}. Only admins can add members to org teams.`);
            return ;
        }
    }
}