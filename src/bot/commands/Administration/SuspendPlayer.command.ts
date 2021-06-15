import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { MLECommand } from "../../helpers/MLECommand";
import { RFAQueue } from "../../../jobs/RFA/RFA.Queue";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { TYPES } from "../../../services/types";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import { Message } from "discord.js";
import { Player } from "../../../models/db/Player/Player.type";
import * as chrono from "chrono-node";
import { Role } from "../../../models/db/Enums/Role";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { Jobs } from "../../../jobs/helpers";
import { IFranchiseStaffService } from "../../../services/FranchiseStaff/FranchiseStaffService";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";

export abstract class SuspendPlayerCommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.FranchiseStaffService)
    franchiseStaffService: IFranchiseStaffService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;

    @Command("suspend :mleid")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Move a player to RFA until the specified date",
        documentation: {
            verboseDescription: "Move a player to RFA until the specified date",
            args: {
                mleid: "The player to suspend",
                datetime:
                    "The date/time when they should be un-suspended; this argument has no specific format, whatever you type will be parsed behind the scenes",
            },
        },
    })
    @MLECommand()
    async suspendPlayer(command: CommandMessage): Promise<void> {
        if (!command.args["mleid"]) {
            await command.reply("Please include the mleid of the player you would like to suspend");
            return;
        }
        if (!command.args["mleid"].toString().match(/^[\d]{5}$/)) {
            await command.reply("Please ensure the mleid is a 5 digit number");
            return;
        }
        const mleid = parseInt(command.args["mleid"]);
        let player: Player;
        let suspensionEndTime: Date;
        try {
            player = await this.playerService.getPlayerByMLEID(mleid, false);
        } catch (e) {
            await command.reply("Could not find a player with that mleid!");
            return;
        }

        if (player.suspended) {
            await command.reply("You can't suspend a player that is already suspended!");
            return;
        }

        await command.reply(
            `Are you sure you would like to suspend ${player.name} of the ${player.team.name}? (yes/no)`
        );

        const timeEntryFunction = async (m: Message): Promise<CollectorHelperFunctionOutput> => {
            try {
                suspensionEndTime = chrono.parseDate(m.content);
                if (suspensionEndTime < new Date()) {
                    return [
                        CollectorHelperExitStatus.WAIT,
                        `Sorry, that looks like ${suspensionEndTime.toISOString()}, and I can't suspend somebody until the past, please try again!`,
                    ];
                }
                return [
                    CollectorHelperExitStatus.SUCCESS,
                    `Okay, I will end ${
                        player.name
                    }'s suspension at ${suspensionEndTime.toISOString()}, okay? (yes/no)`,
                ];
            } catch (e) {
                return [CollectorHelperExitStatus.FAIL, "Sorry, I couldn't understand that date!"];
            }
        };
        const timeConfirmationFunction = async (m: Message): Promise<CollectorHelperFunctionOutput> => {
            if (m.content.toLowerCase() === "yes") {
                return [CollectorHelperExitStatus.SUCCESS, "Okay, please wait!"];
            } else {
                collector.add(timeEntryFunction).add(timeConfirmationFunction);
                return [CollectorHelperExitStatus.SUCCESS, "Okay, when would you like their suspension to end?"];
            }
        };

        const isFranchiseStaff = await this.franchiseStaffService.isFranchiseStaff(player);

        const collector = new MultiMessageCollectorHelper(command);
        collector
            .add(async (m: Message): Promise<CollectorHelperFunctionOutput> => {
                if (m.content.toLowerCase() === "yes")
                    return [CollectorHelperExitStatus.SUCCESS, `When should ${player.name}'s suspension end?`];
                // TODO: Change to .DIE after #97 is complete
                else return [CollectorHelperExitStatus.FAIL, "`Yes` or `Cancel` required."];
            })
            .add(timeEntryFunction)
            .add(timeConfirmationFunction);
        if (!isFranchiseStaff) {
            collector.finally(async () => {
                const msDiff = suspensionEndTime.getTime() - new Date().getTime();
                await this.playerService.updatePlayer({ team: "RFA", suspended: true, role: Role.NONE }, player.id);
                await RFAQueue.queue.add(Jobs.RFA, { mleid: player.mleid }, { delay: msDiff });
                await command.reply("Suspension applied...");
            });
        } else {
            collector.finally(async () => {
                const server = await this.dhs.getMainServer();
                const serverRoles = server.roles.cache;
                if (!serverRoles) throw new Error(`No roles found in server with id=${server.id}`);
                const role = serverRoles.find(role => role.name.toLowerCase() === "restricted fa");
                if (!role) throw new Error(`Couldn't find Restricted FA role in server with id=${server.id}`);

                const msDiff = suspensionEndTime.getTime() - new Date().getTime();
                await this.playerService.updatePlayer({ suspended: true, role: Role.NONE }, player.id);
                await RFAQueue.queue.add(Jobs.RFA, { mleid: player.mleid }, { delay: msDiff });
                await command.reply("Suspension applied...");

                const member = await server.members.fetch(player.discordId);
                member.roles.add(role);
            });
        }
        collector.start();
    }
}
