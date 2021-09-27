"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SuspendPlayerCommand = void 0;
const discord_1 = require("@typeit/discord");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const MLECommand_1 = require("../../helpers/MLECommand");
const RFA_Queue_1 = require("../../../jobs/RFA/RFA.Queue");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const CollectorHelpers_1 = require("../../helpers/CollectorHelpers");
const chrono = __importStar(require("chrono-node"));
const Role_1 = require("../../../models/db/Enums/Role");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const helpers_1 = require("../../../jobs/helpers");
class SuspendPlayerCommand {
    async suspendPlayer(command) {
        if (!command.args["mleid"]) {
            await command.reply("Please include the mleid of the player you would like to suspend");
            return;
        }
        if (!command.args["mleid"].toString().match(/^[\d]{5}$/)) {
            await command.reply("Please ensure the mleid is a 5 digit number");
            return;
        }
        const mleid = parseInt(command.args["mleid"]);
        let player;
        let suspensionEndTime;
        try {
            player = await this.playerService.getPlayerByMLEID(mleid, false);
        }
        catch (e) {
            await command.reply("Could not find a player with that mleid!");
            return;
        }
        if (player.suspended) {
            await command.reply("You can't suspend a player that is already suspended!");
            return;
        }
        await command.reply(`Are you sure you would like to suspend ${player.name} of the ${player.team.name}? (yes/no)`);
        const timeEntryFunction = async (m) => {
            try {
                suspensionEndTime = chrono.parseDate(m.content);
                if (suspensionEndTime < new Date()) {
                    return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT, `Sorry, that looks like ${suspensionEndTime.toISOString()}, and I can't suspend somebody until the past, please try again!`];
                }
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS, `Okay, I will end ${player.name}'s suspension at ${suspensionEndTime.toISOString()}, okay? (yes/no)`];
            }
            catch (e) {
                return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL, "Sorry, I couldn't understand that date!"];
            }
        };
        const timeConfirmationFunction = async (m) => {
            if (m.content.toLowerCase() === "yes") {
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS, "Okay, please wait!"];
            }
            else {
                collector.add(timeEntryFunction).add(timeConfirmationFunction);
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS, "Okay, when would you like their suspension to end?"];
            }
        };
        const isFranchiseStaff = await this.franchiseStaffService.isFranchiseStaff(player);
        const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(command);
        collector
            .add(async (m) => {
            if (m.content.toLowerCase() === "yes")
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS, `When should ${player.name}'s suspension end?`];
            // TODO: Change to .DIE after #97 is complete
            else
                return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL, "`Yes` or `Cancel` required."];
        })
            .add(timeEntryFunction)
            .add(timeConfirmationFunction);
        if (!isFranchiseStaff) {
            collector.finally(async () => {
                const msDiff = suspensionEndTime.getTime() - new Date().getTime();
                await this.playerService.updatePlayer({ team: "RFA", suspended: true, role: Role_1.Role.NONE }, player.id);
                await RFA_Queue_1.RFAQueue.queue.add(helpers_1.Jobs.RFA, { mleid: player.mleid }, { delay: msDiff });
                await command.reply("Suspension applied...");
            });
        }
        else {
            collector.finally(async () => {
                const server = await this.dhs.getMainServer();
                const serverRoles = server.roles.cache;
                if (!serverRoles)
                    throw new Error(`No roles found in server with id=${server.id}`);
                const role = serverRoles.find(role => role.name.toLowerCase() === "restricted fa");
                if (!role)
                    throw new Error(`Couldn't find Restricted FA role in server with id=${server.id}`);
                const msDiff = suspensionEndTime.getTime() - new Date().getTime();
                await this.playerService.updatePlayer({ suspended: true, role: Role_1.Role.NONE }, player.id);
                await RFA_Queue_1.RFAQueue.queue.add(helpers_1.Jobs.RFA, { mleid: player.mleid }, { delay: msDiff });
                await command.reply("Suspension applied...");
                const member = await server.members.fetch(player.discordId);
                member.roles.add(role);
            });
        }
        collector.start();
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], SuspendPlayerCommand.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FranchiseStaffService),
    __metadata("design:type", Object)
], SuspendPlayerCommand.prototype, "franchiseStaffService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], SuspendPlayerCommand.prototype, "dhs", void 0);
__decorate([
    (0, discord_1.Command)("suspend :mleid"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Move a player to RFA until the specified date",
        documentation: {
            verboseDescription: "Move a player to RFA until the specified date",
            args: {
                mleid: "The player to suspend",
                datetime: "The date/time when they should be un-suspended; this argument has no specific format, whatever you type will be parsed behind the scenes"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], SuspendPlayerCommand.prototype, "suspendPlayer", null);
exports.SuspendPlayerCommand = SuspendPlayerCommand;
