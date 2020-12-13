import { Command, CommandMessage } from "@typeit/discord";
import { Message, MessageEmbed, MessageReaction, User } from "discord.js";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType } from "../../helpers/CollectorHelpers";
import { MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers/MultiMessageCollectorHelper";
import { MLECommand } from "../../helpers/MLECommand";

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

export abstract class StartScrimCommand {
    @Command("startScrim")
    @MLECommand()
    async startScrim(command: CommandMessage) {
        const collector = new MultiMessageCollectorHelper(command);

        const embed = await command.reply(initEmbed);
        for (const r of reactions) {
            await embed.react(r);
        }
        await embed.edit(queueEmbed);

        collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
            await reaction.users.remove(user.id);
            switch (reaction.emoji.name) {
                case '✅':
                    return [CollectorHelperExitStatus.FAIL, "You lose. Get good. GC Never. Back to bronze"];

                case '🚫':
                    return [CollectorHelperExitStatus.WAIT, "Yoot"];

                case '⬆️':
                    return [CollectorHelperExitStatus.WAIT, "Yeet"];

                default:
                    return [CollectorHelperExitStatus.SUCCESS, "Thank you for not killing people today."];
            }

        }, {
            collectorType: CollectorType.REACTION,
            collectorTarget: embed,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        collector.add(async (message: Message) => {
            return [CollectorHelperExitStatus.SUCCESS, "This is the second part of the puzzle kiddo"];
        })

        collector.start();

    }
}