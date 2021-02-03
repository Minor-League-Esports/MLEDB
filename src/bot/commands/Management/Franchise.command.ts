import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {Player} from "../../../models/db/Player/Player.type";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import { ITeamManagementService } from "../../../services/Team/TeamManagementService";
import { ITeamService } from "../../../services/Team/TeamService";
import { Team } from "../../../models/db/Team/Team.type";
import { Mode } from "../../../models/db/Enums/Mode";
import { ILeagueService } from "../../../services/League/LeagueService";
import { League } from "../../../models/db/Enums/League";
import {RequestContextGuard} from "../../guards/RequestContextGuard";


export abstract class FranchiseCommand {
    @lazyInject(TYPES.TeamManagementService) teamManagementService: ITeamManagementService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("assignFM :teamName :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN,
        description:"Assign a Franchise Manager",
    })
    @MLECommand()
    async assignFM(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!assignFM [teamName] [mleid]`");
            return;
        }
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!assignFM [teamName] [mleid]`");
            return;
        }
        let team: Team;
        let player: Player;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        try {
            player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);
        } catch (e){
            await command.reply("Invalid MLEID given, did you type it correctly?");
            return;
        }
        await this.teamManagementService.assignFranchiseManager(team, player);
        await command.reply(`${player.name} is now the FM of the ${team.name}!`);
    }

    @Command("removeFM :teamName")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier:AuthenticationTier.ADMIN, //assign an authentication tier for command
        description:"Remove a Franchise Manager", //a short description of the command

    })
    @MLECommand()
    async removeFM(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!removeFM [teamName]`");
            return;
        }
        let team: Team;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        await this.teamManagementService.removeFranchiseManager(team);
        await command.reply(`The FM of the ${team.name} has been successfully removed.`);
    }

    @Command("assignGM :teamName :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN,
        description:"Assign a General Manager",

    })
    @MLECommand()
    async assignGM(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!assignGM [teamName] [mleid]`");
            return;
        }
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!assignGM [teamName] [mleid]`");
            return;
        }
        let team: Team;
        let player: Player;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        try {
            player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);
        } catch (e){
            await command.reply("Invalid MLEID given, did you type it correctly?");
            return;
        }
        await this.teamManagementService.assignGeneralManager(team, player);
        await command.reply(`${player.name} is now the GM of the ${team.name}!`);
    }

    @Command("removeGM :teamName")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN, //assign an authentication tier for command
        description:"Remove a General Manager", //a short description of the command

    })
    @MLECommand()
    async removeGM(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!removeGM [teamName]`");
            return;
        }
        let team: Team;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        await this.teamManagementService.removeGeneralManager(team);
        await command.reply(`The GM of the ${team.name} has been successfully removed.`);
    }

    @Command("assignAGM :teamName :mode :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN, //assign an authentication tier for command
        description:"Assign an Assistant General Manager", //a short description of the command

    })
    @MLECommand()
    async assignAGM(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!assignAGM [teamName] [mode] [mleid]`");
            return;
        }
        if (!command.args["mode"]) {
            await command.reply("Game mode is missing, please use format `!assignAGM [teamName] [mode] [mleid]`");
            return;
        }
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!assignAGM [teamName] [mode] [mleid]`");
            return;
        }
        let team: Team;
        let player: Player;
        let mode: Mode;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        try {
            player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);
        } catch (e){
            await command.reply("Invalid MLEID given, did you type it correctly?");
            return;
        }
        let modeString: string;
        if(command.args["mode"] === "doubles"){
            mode = Mode.DOUBLES;
            modeString = "2s";
        } else if (command.args["mode"] === "standard"){
            mode = Mode.STANDARD;
            modeString = "3s";
        } else {
            await command.reply("Invalid game mode given, game mode must be either `standard` or `doubles`.");
            return;
        }
        await this.teamManagementService.assignAssistantGeneralManager(team, mode, player);
        await command.reply(`${player.name} is now the AGM of the ${modeString} ${team.name}!`);
    }

    @Command("removeAGM :teamName :mode")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN, //assign an authentication tier for command
        description:"Remove an Assistant General Manager", //a short description of the command

    })
    @MLECommand()
    async removeAGM(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!removeAGM [teamName] [mode]`");
            return;
        }
        if (!command.args["mode"]) {
            await command.reply("Game mode is missing, please use format `!removeAGM [teamName] [mode]`");
            return;
        }
        let team: Team;
        let mode: Mode;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        let modeString: string;
        if(command.args["mode"] === "doubles"){
            mode = Mode.DOUBLES;
            modeString = "2s";
        } else if (command.args["mode"] === "standard"){
            mode = Mode.STANDARD;
            modeString = "3s";
        } else {
            await command.reply("Invalid game mode given, game mode must be either `standard` or `doubles`.");
            return;
        }
        await this.teamManagementService.removeAssistantGeneralManager(team, mode);
        await command.reply(`The AGM of the ${modeString} ${team.name} has been successfully removed.`);
    }

    @Command("assignCaptain :teamName :league :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN, //assign an authentication tier for command
        description:"Assign a captain", //a short description of the command

    })
    @MLECommand()
    async assignCaptain(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!assignCaptain [teamName] [league] [mleid]`");
            return;
        }
        if (!command.args["league"]) {
            await command.reply("League is missing, please use format `!assignCaptain [teamName] [league] [mleid]`");
            return;
        }
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!assignCaptain [teamName] [league] [mleid]`");
            return;
        }
        let team: Team;
        let league: League;
        let player: Player;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        try {
            league = await this.leagueService.resolveLeague(command.args["league"]);
        } catch (e){
            await command.reply("Invalid league given, did you type it correctly?");
            return;
        }
        try {
            player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);
        } catch (e){
            await command.reply("Invalid MLEID given, did you type it correctly?");
            return;
        }
        await this.teamManagementService.assignCaptain(team, league, player);
        await command.reply(`${player.name} is now the Captain of the ${league} ${team.name}!`);
    }

    @Command("removeCaptain :teamName :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN, //assign an authentication tier for command
        description:"Remove a captain", //a short description of the command

    })
    @MLECommand()
    async removeCaptain(command: CommandMessage): Promise<void> {
        if (!command.args["teamName"]) {
            await command.reply("Team name is missing, please use format `!removeCaptain [teamName] [league]`");
            return;
        }
        if (!command.args["league"]) {
            await command.reply("League is missing, please use format `!removeCaptain [teamName] [league]`");
            return;
        }
        let team: Team;
        let league: League;
        try {
            team = await this.teamService.getTeamByName(command.args["teamName"]);
        } catch(e){
            await command.reply("Invalid team name given, did you type it correctly?");
            return;
        }
        try {
            league = await this.leagueService.resolveLeague(command.args["league"]);
        } catch (e){
            await command.reply("Invalid league given, did you type it correctly?");
            return;
        }
        try{
            await this.teamManagementService.removeCaptain(team, league);
            await command.reply(`The Captain of the ${league} ${team.name} has been successfully removed.`);
        } catch(e) {
            await command.reply(e.message);
            return;
        }
    }
}