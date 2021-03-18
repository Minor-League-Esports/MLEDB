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
import { Message } from "discord.js";
import {
    CollectorHelperExitStatus, 
    CollectorHelperFunctionOutput, 
    MultiMessageCollectorHelper 
} from "../../helpers/CollectorHelpers";
import { ITeamToCaptainService } from "../../../services/TeamToCaptain/TeamToCaptainService";
import { TeamToCaptain } from "../../../models/db/TeamToCaptain/TeamToCaptain.type";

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
            await command.reply("Invalid league given, did you type it correctly?");
            return false;
        }
        return true;
    } catch (e){
        await command.reply("Invalid league given, did you type it correctly?");
        return false;
    }
}

const confirmMove = async (m: Message): Promise<CollectorHelperFunctionOutput> => {
    if(m.content.toLowerCase() === "yes") {
        return [CollectorHelperExitStatus.SUCCESS, "Okay, please wait!"];
    } else if(m.content.toLowerCase() === "no"){
        return [CollectorHelperExitStatus.DIE, "Okay, transaction cancelled."];
    } else {
        return [CollectorHelperExitStatus.FAIL, "\"Yes\" or \"No\" is needed."];
    }
};

export abstract class FranchiseCommand {
    @lazyInject(TYPES.TeamManagementService) teamManagementService: ITeamManagementService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.TeamToCaptainService) teamToCaptainService: ITeamToCaptainService;

    @Command("assignFM :teamName :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier:AuthenticationTier.LO,
        description:"Assign a Franchise Manager",
        documentation: {
            verboseDescription: "Assign a Franchise Manager (FM) to a team",
            args: {
                teamName: "The team to assign an FM to",
                mleid: "The MLEID of the new FM"
            }
        }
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

        await command.reply(`Are you sure you would like assign ${player.name} to the FM position for the ${team.name}? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            await this.teamManagementService.assignFranchiseManager(team, player);
            await command.reply(`${player.name} is now the FM of the ${team.name}!`);
        });
        collector.start();
    }

    @Command("removeFM :teamName")
    @Guard(AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier:AuthenticationTier.LO,
        description:"Remove a Franchise Manager",
        documentation: {
            verboseDescription: "Remove a Franchise Manager (FM) from a team",
            args: {
                teamName: "The team from which to remove the current FM"
            }
        }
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
        const team: Team = await this.teamService.getTeamByName(command.args["teamName"], ["franchiseManager"]);
        const fm: (Player | undefined) = team.franchiseManager;

        if (fm == undefined){
            await command.reply(`The ${team.name} do not have a Franchise Manager currently assigned.`);
            return;
        }
        await command.reply(`Are you sure you would like remove ${(fm as Player).name} from the FM position for the ${team.name}? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            await this.teamManagementService.removeFranchiseManager(team);
            await command.reply(`${(fm as Player).name} has been removed as the FM of the ${team.name}.`);
        });
        collector.start();
    }

    @Command("assignGM :teamName :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier:AuthenticationTier.LO,
        description:"Assign a General Manager",

        documentation: {
            verboseDescription: "Assign a General Manager (GM) to a team",
            args: {
                teamName: "The team to assign a GM to",
                mleid: "The MLEID of the new GM"
            }
        }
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

        await command.reply(`Are you sure you would like assign ${player.name} to the GM position for the ${team.name}? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            await this.teamManagementService.assignGeneralManager(team, player);
            await command.reply(`${player.name} is now the GM of the ${team.name}!`);
        });
        collector.start();
    }

    @Command("removeGM :teamName")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier:AuthenticationTier.LO,
        description:"Remove a General Manager",
        documentation: {
            verboseDescription: "Remove a General Manager (GM) from a team",
            args: {
                teamName: "The team from which to remove the GM",
            }
        }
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
        const player: Player | undefined = team.generalManager;

        if (player == undefined){
            await command.reply(`The ${team.name} do not have a General Manager currently assigned.`);
            return;
        }
        await command.reply(`Are you sure you would like remove ${(player as Player).name} from the GM position for the ${team.name}? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            await this.teamManagementService.removeGeneralManager(team);
            await command.reply(`${(player as Player).name} has been removed as the GM of the ${team.name}.`);
        });
        collector.start();
    }

    @Command("assignAGM :teamName :mode :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier:AuthenticationTier.LO,
        description:"Assign an Assistant General Manager",
        documentation: {
            verboseDescription: "Assign an Assistant General Manager (AGM) to a team",
            args: {
                teamName: "The team to assign an AGM to",
                mode: "The mode (Doubles/Standard) the new AGM is responsible for",
                mleid: "The MLEID of the new AGM"
            }
        }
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

        await command.reply(`Are you sure you would like assign ${player.name} to the ${command.args["mode"]} AGM position for the ${team.name}? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            await this.teamManagementService.assignAssistantGeneralManager(team, mode, player);
            await command.reply(`${player.name} is now the AGM of the ${command.args["mode"]} ${team.name}!`);
        });
        collector.start();
    }

    @Command("removeAGM :teamName :mode")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier:AuthenticationTier.LO, 
        description:"Remove an Assistant General Manager", 
        documentation: {
            verboseDescription: "Remove an Assistant General Manager (AGM) from a team",
            args: {
                teamName: "The team from which to remove an AGM",
                mode: "The mode (Doubles/Standard) of the AGM to remove"
            }
        }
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
        const doubleAGM: Player | undefined = team.doublesAssistantGeneralManager;
        const tripleAGM: Player | undefined = team.standardAssistantGeneralManager;
        const player = (mode == Mode.DOUBLES ? doubleAGM : tripleAGM);

        if (player == undefined){
            await command.reply(`The ${team.name} do not have a ${command.args["mode"]} AGM currently assigned.`);
            return;
        }
        await command.reply(`Are you sure you would like remove ${(player as Player).name} from the ${command.args["mode"]} AGM position for the ${team.name}? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            await this.teamManagementService.removeAssistantGeneralManager(team, mode);
            await command.reply(`${(player as Player).name} has been removed from the ${team.name} ${command.args["mode"]} AGM position.`);
        });
        collector.start();
    }

    @Command("assignCaptain :teamName :league :mleid")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier:AuthenticationTier.LO,
        description:"Assign a captain",
        documentation: {
            verboseDescription: "Assign a Captain to a team",
            args: {
                teamName: "The team to assign a Captain to",
                league: "The league the new Captain is responsible for",
                mleid: "The MLEID of the new Captain"
            }
        }
    })
    @MLECommand()
    async assignCaptain(command: CommandMessage): Promise<void> {
        console.log(1);
        const argsReady = await checkArgs(command, "!assignCaptain [teamName] [league] [mleid]", "teamName", "league", "mleid");
        console.log(argsReady);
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

        await command.reply(`Are you sure you would like assign ${player.name} as the ${team.name} ${league.toLowerCase()} league captain? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            try{
                await this.teamManagementService.assignCaptain(team, league, player);
            } catch(e) {
                await command.reply("Player already has a captain position, remove them from their current position before assigning a new one.");
                return;
            }   
            await command.reply(`${player.name} is now the Captain of the ${league.toLowerCase()} league ${team.name}!`);
        });
        collector.start();
    }

    @Command("removeCaptain :teamName :league")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier:AuthenticationTier.LO,
        description:"Remove a Captain",
        documentation: {
            verboseDescription: "Remove a Captain from a team",
            args: {
                teamName: "The team from which to remove a Captain",
                league: "The league of the Captain to remove",
            }
        }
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
        let playerTTC: TeamToCaptain | null;
        let player: Player;
        try{
            playerTTC = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name,league);
            if(playerTTC === null || playerTTC?.player === undefined ){
                await command.reply(`The ${league} ${team.name} do not have a captain.`);
                return;
            }
            player = playerTTC.player;
        } catch(e) {
            await command.reply(`The ${league} ${team.name} do not have a captain.`);
            return;
        }
        await command.reply(`Are you sure you would like remove ${player.name} as the ${team.name} ${league.toLowerCase()} league captain? (yes/no)`);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(confirmMove).finally(async () => {
            await this.teamManagementService.removeCaptain(team, league);
            await command.reply(`${player.name} has been removed from the ${team.name} ${league.toLowerCase()} league captain position.`);
        });
        collector.start();
    }
}