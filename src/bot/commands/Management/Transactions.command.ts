// import {Command, CommandMessage, Guard} from "@typeit/discord";
// import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
// import {Role} from "../../../models/db/Enums/Role";
// import {Team} from "../../../models/db/Team/Team.type";
// import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
// import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
// import {lazyInject} from "../../../services/inversify.config";
// import {IPlayerService} from "../../../services/Player/PlayerService";
// import {TYPES} from "../../../services/types";
// import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
// import {MLECommand} from "../../helpers/MLECommand";

// export abstract class TransactionsCommand {
//     @lazyInject(TYPES.PlayerService) ps: IPlayerService;
//     @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
//     @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;



//     async parseTeam(arg: string): Promise<Team | undefined> {
        
//     }

//     async parseRole(arg: string): Promise<Role | undefined> {

//     }

//     async parseCode(arg: string): Promise<TransactionOffer | undefined> {

//     }
    


//     @Command("assign :team :position :mention")
//     @Guard(AuthenticationGuard(AuthenticationTier.LO))
//     @MLECommand()
//     async assign(command: CommandMessage): Promise<void> {
//         /*
//         As LO set somebody to the specified position.
//         This is a powerful command because LO knows what they're doing panDerp
//         */
        
//         if (!command.mentions.members?.size || command.mentions.members.size > 1) {
//             await command.author.send(
//                 await this.des.getGenericEmbed("You must ping exactly one player to assign them a position.")
//             );
//         }

//         const mention = command.mentions.members?.first();

//         const team = await this.parseTeam(command.args["team"]);
//         const role = await this.parseRole(command.args["position"]);
//         const player = await this.ps.getPlayerByDiscordId();
//     }

//     @Command("sign :team :slot :mention")
//     @Guard(AuthenticationGuard(AuthenticationTier.LO))
//     @MLECommand()
//     async sign(command: CommandMessage): Promise<void> {
//         /*
//         As LO set somebody to the specified roster slot.
//         This is a powerful command because LO knows what they're doing panDerp
//         */
//     }

//     @Command("appoint :position :mention")
//     @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
//     @MLECommand()
//     async appoint(command: CommandMessage): Promise<void> {
//         /*
//         Appoint somebody to a franchise position that is lower than your own. 
//         */
//     }

//     @Command("offer :mention")
//     @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
//     @MLECommand()
//     async offer(command: CommandMessage): Promise<void> {
//         /*
//         Create a new offer.
//         Verify that the offer is valid, and then post the offer.
//         */
//     }

//     @Command("accept :code")
//     @Guard(AuthenticationGuard(AuthenticationTier.PLAYER))
//     @MLECommand()
//     async accept(command: CommandMessage): Promise<void> {
//         /*
//         Accept a currently open transaction.
//         Deny any other open transactions.
//         */
//     }

//     @Command("reject :code")
//     @Guard(AuthenticationGuard(AuthenticationTier.PLAYER))
//     @MLECommand()
//     async reject(command: CommandMessage): Promise<void> {
//         /*
//         Deny a currently open transaction.
//         */
//     }
// }
