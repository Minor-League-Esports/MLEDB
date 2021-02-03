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

async function checkArgs(command: CommandMessage, commandSyntax: string, ...argsNeeded: string[]): Promise<boolean> {
    if(argsNeeded.includes("teamName") && !command.args["teamName"]){
        await command.reply(`Team name is missing, please use format \`${commandSyntax}\``);
        return false;
    }
    if(argsNeeded.includes("mleid") && !command.args["mleid"]){
        await command.reply(`MLEID is missing, please use format \`${commandSyntax}\``);
        return false;
    }
    if(argsNeeded.includes("mode") && !command.args["mode"]){
        await command.reply(`Game mode is missing, please use format \`${commandSyntax}\``);
        return false;
    }
    if(argsNeeded.includes("league") && !command.args["league"]){
        await command.reply(`League is missing, please use format \`${commandSyntax}\``);
        return false;
    }
    return true;
}

async function checkTeamName(command: CommandMessage, ts: ITeamService): Promise<boolean> {
    try {
        await ts.getTeamByName(command.args["teamName"]);
        return true;
    } catch(e){
        await command.reply("Invalid team name given, did you type it correctly?");
        return false;
    }
}

async function checkMLEID(command: CommandMessage, ps: IPlayerService): Promise<boolean> {
    try {
        await ps.getPlayerByMLEID(command.args["mleid"], true);
        return true;
    } catch(e){
        await command.reply("Invalid MLEID given, did you type it correctly?");
        return false;
    }
}

async function checkMode(command: CommandMessage): Promise<boolean> {
    if(command.args["mode"] !== "doubles" && command.args["mode"] !== "standard"){
        await command.reply("Invalid game mode given, game mode must be either `standard` or `doubles`.");
        return false;
    }
    return true;
}

function resolveMode(command:CommandMessage): Mode {
    if(command.args["mode"] === "doubles"){
        return Mode.DOUBLES;
    } else {
        return Mode.STANDARD;
    }
}

async function checkLeague(command: CommandMessage, ls: ILeagueService): Promise<boolean> {
    try {
        const l = await ls.resolveLeague(command.args["league"]);
        if(l == League.UNKNOWN){
            return false;
        }
        return true;
    } catch (e){
        await command.reply("Invalid league given, did you type it correctly?");
        return false;
    }
}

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
        const argsReady = await checkArgs(command, "!assignFM [teamName] [mleid]", "teamName", "mleid");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        const mleidValid = await checkMLEID(command, this.playerService);
        if(!teamNameValid || !mleidValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);
        const player: Player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);
    
        await this.teamManagementService.assignFranchiseManager(team, player);
        await command.reply(`${player.name} is now the FM of the ${team.name}!`);
    }

    @Command("removeFM :teamName")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier:AuthenticationTier.ADMIN,
        description:"Remove a Franchise Manager",

    })
    @MLECommand()
    async removeFM(command: CommandMessage): Promise<void> {
        const argsReady = await checkArgs(command, "!removeFM [teamName]", "teamName");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        if(!teamNameValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);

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
        const argsReady = await checkArgs(command, "!assignGM [teamName] [mleid]", "teamName", "mleid");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        const mleidValid = await checkMLEID(command, this.playerService);
        if(!teamNameValid || !mleidValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);
        const player: Player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);

        await this.teamManagementService.assignGeneralManager(team, player);
        await command.reply(`${player.name} is now the GM of the ${team.name}!`);
    }

    @Command("removeGM :teamName")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN,
        description:"Remove a General Manager",

    })
    @MLECommand()
    async removeGM(command: CommandMessage): Promise<void> {
        const argsReady = await checkArgs(command, "!removeGM [teamName]", "teamName");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        if(!teamNameValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);

        await this.teamManagementService.removeGeneralManager(team);
        await command.reply(`The GM of the ${team.name} has been successfully removed.`);
    }

    @Command("assignAGM :teamName :mode :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN,
        description:"Assign an Assistant General Manager",

    })
    @MLECommand()
    async assignAGM(command: CommandMessage): Promise<void> {
        const argsReady = await checkArgs(command, "!assignAGM [teamName] [mode] [mleid]", "teamName", "mode", "mleid");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        const mleidValid = await checkMLEID(command, this.playerService);
        const modeValid = await checkMode(command);
        if(!teamNameValid || !mleidValid || !modeValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);
        const player: Player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);
        const mode: Mode = resolveMode(command);

        await this.teamManagementService.assignAssistantGeneralManager(team, mode, player);
        await command.reply(`${player.name} is now the AGM of the ${command.args["mode"]} ${team.name}!`);
    }

    @Command("removeAGM :teamName :mode")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN, 
        description:"Remove an Assistant General Manager", 

    })
    @MLECommand()
    async removeAGM(command: CommandMessage): Promise<void> {
        const argsReady = await checkArgs(command, "!removeAGM [teamName] [mode] ", "teamName", "mode");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        const modeValid = await checkMode(command);
        if(!teamNameValid || !modeValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);
        const mode: Mode = resolveMode(command);

        await this.teamManagementService.removeAssistantGeneralManager(team, mode);
        await command.reply(`The AGM of the ${command.args["mode"]} ${team.name} has been successfully removed.`);
    }

    @Command("assignCaptain :teamName :league :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN,
        description:"Assign a captain",

    })
    @MLECommand()
    async assignCaptain(command: CommandMessage): Promise<void> {
        const argsReady = await checkArgs(command, "!assignCaptain [teamName] [league] [mleid]", "teamName", "league", "mleid");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        const mleidValid = await checkMLEID(command, this.playerService);
        const leagueValid = await checkLeague(command, this.leagueService);
        if(!teamNameValid || !mleidValid || !leagueValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);
        const player: Player = await this.playerService.getPlayerByMLEID(command.args["mleid"], true);
        const league: League = await this.leagueService.resolveLeague(command.args["league"]);

        await this.teamManagementService.assignCaptain(team, league, player);
        await command.reply(`${player.name} is now the Captain of the ${league} ${team.name}!`);
    }

    @Command("removeCaptain :teamName :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier:AuthenticationTier.ADMIN,
        description:"Remove a captain",

    })
    @MLECommand()
    async removeCaptain(command: CommandMessage): Promise<void> {
        const argsReady = await checkArgs(command, "!removeCaptain [teamName] [league]", "teamName", "league");
        if (!argsReady) {
            return;
        }

        const teamNameValid = await checkTeamName(command, this.teamService);
        const leagueValid = await checkLeague(command, this.leagueService);
        if(!teamNameValid || !leagueValid){
            return;
        }
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"]);
        const league: League = await this.leagueService.resolveLeague(command.args["league"]);

        try{
            await this.teamManagementService.removeCaptain(team, league);
            await command.reply(`The Captain of the ${league} ${team.name} has been successfully removed.`);
        } catch(e) {
            await command.reply(e.message);
            return;
        }
    }
}