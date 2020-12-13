import { Command, CommandMessage } from "@typeit/discord";
import { Player } from "../../../models/db/Player/Player.type";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { injectable } from "inversify";
import { MessageEmbed, MessageReaction, ReactionCollector, User } from "discord.js";
import { IPlayerService } from "../../../services/Player/PlayerService";

const reactions = ["✅", "🚫", "2️⃣", "3️⃣", "🔠", "⬆️", "⬇️"];

const defaultColor = "#2A4B82";
const logoUrl = "https://i.imgur.com/6anH1sI.png";
const title = "MLE Scrim Queue";
const desc = `Set your queue preferences.
When you are finished, press ✅ to enter the queue.
Press 🚫 at any time to cancel.`;

const doublesOption = ["2️⃣ - Doubles", "Enter the 2s queue"];
const standardOption = ["3️⃣ - Standard", "Enter the 3s queue"];
const fourmansOption = [
    "🔠 - 4mans",
    "Enter the 4mans-style queue. \nThis option may **increase** queue times."];
const playUpOption = [
    "⬆️ - Play Up",
    "If necessary, you are willing to play in **higher** league scrims. \nThis option may **decrease** queue times."
];
const playDownOption = [
    "⬇️ - Play Down",
    "If necessary, you are willing to play in **lower** league scrims. \nThis option may **decrease** queue times."
];

const initEmbed = new MessageEmbed()
    .setColor(defaultColor)
    .setThumbnail(logoUrl)
    .setTitle(title)
    .setDescription("Initializing, please wait...");

const queueEmbed = new MessageEmbed()
    .setColor(defaultColor)
    .setThumbnail(logoUrl)
    .setTitle(title)
    .setDescription(desc)
    .addField(doublesOption[0], doublesOption[1])
    .addField(standardOption[0], standardOption[1])
    .addField(fourmansOption[0], fourmansOption[1])
    .addField(playUpOption[0], playUpOption[1])
    .addField(playDownOption[0], playDownOption[1]);

let cancelled = false;

@injectable()
export abstract class QueueCommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("startScrim")
    @MLECommand()
    async queue(command: CommandMessage) {

        try {
            const player: Player = await this.playerService.getPlayerByDiscordId(command.author.id);

            // send a message, then add the reactions, then edit in the embed
            // done this way because the reactionCollector doesn't start until after all the reactions are added
            // message is an object because I couldn't figure out how to make message.reply include both an embed and a ping
            // TODO: Possibly change this
            const queueMessage = await command.channel.send({ content: `<@${command.author.id}>`, embed: initEmbed });

            // Ensure that order of reactions is correct
            for (let react of reactions) {
                await queueMessage.react(react);
            }

            await queueMessage.edit({ content: `<@${command.author.id}>`, embed: queueEmbed });

            // The filter has to be defined here because we need the bot and user discordIds for filtering
            const reactionFilter = (reaction: MessageReaction, user: User) => {
                // TODO: Put this logic into ReactionMessageCollectorHelper
                if (user.id === queueMessage.author.id) { return false; } // ignore myself
                if (user.id !== command.author.id) {
                    reaction.remove();
                    return false;
                }
                if (!reactions.includes(reaction.emoji.name)) {
                    reaction.remove();
                    return false;
                }

                // we already filtered out illegal reactions, so any remaining are safe to be assumed legal
                switch (reaction.emoji.name) {
                    case reactions[0]:
                        reactionCollector.stop();
                        return false;

                    case reactions[1]:
                        cancelled = true;
                        reactionCollector.stop();
                        return false;

                    default:
                        return false;
                }
            };

            const reactionCollector = new ReactionCollector(queueMessage, reactionFilter);
            reactionCollector.on("collect", (reaction) => {
                switch (reaction.emoji.name) {
                    case reactions[2]:
                        command.reply("You queued for 2s");
                        return false;

                    case reactions[3]:
                        command.reply("You queued for 3s");
                        return false;

                    default:
                        return false;
                }
            });
            reactionCollector.on("dispose", (reaction) => {
                switch (reaction.emoji.name) {
                    case reactions[2]:
                        command.reply("You un-queued for 2s");
                        return false;

                    case reactions[3]:
                        command.reply("You un-queued for 3s");
                        return false;

                    default:
                        return false;
                }
            });
            reactionCollector.on("end", (collected) => {
                if (cancelled) { return command.reply("Queue cancelled. Feel free to start over again."); }
                console.log(JSON.stringify(collected, null, 2));
            });

        } catch (e) {
            await command.reply("You do not appear to be in MLE!");
            console.log(e);
        }
    }
}