import { Message, MessageEmbed } from "discord.js"
import { injectable } from "inversify";

export interface IScrimService {
    reactions(): Promise<Array<string>>;

    defaultColor(): Promise<string>;

    logoUrl(): Promise<string>;

    initTitle(): Promise<string>;

    queueDescription(): Promise<string>;

    queueOptionDoubles(): Promise<Array<string>>;

    queueOptionStandard(): Promise<Array<string>>;

    queueOptionBo5(): Promise<Array<string>>;

    queueOptionBo7(): Promise<Array<string>>;

    queueOption4mans(): Promise<Array<string>>;

    getInitEmbed(): Promise<MessageEmbed>;

    setupInitEmbed(message: Message): Promise<void>;

    getQueueEmbed(): Promise<MessageEmbed>;

    initializeStartScrim(message: Message): Promise<Message>;
}

@injectable()
export class ScrimService implements IScrimService {
    async reactions() {
        return ["✅", "🚫", "2️⃣", "3️⃣", "5️⃣", "7️⃣", "🔠"];
    }

    async defaultColor() {
        return "#2A4B82";
    }

    async logoUrl() {
        return "https://i.imgur.com/6anH1sI.png";
    }

    async initTitle() {
        return "MLE Scrim Queue";
    }

    async queueDescription(): Promise<string> {
        return `Set your queue preferences.
When you are finished, press ✅ to enter the queue.
Press 🚫 at any time to cancel.`;
    }

    async queueOptionDoubles() {
        return ["2️⃣ - Doubles", "Create a 2s scrim (default)"];
    }

    async queueOptionStandard() {
        return ["3️⃣ - Standard", "Create a 3s scrim"];
    }

    async queueOptionBo5() {
        return ["5️⃣ - Best of 5", "Create a Best of 5 Scrim (default)"];
    }

    async queueOptionBo7() {
        return ["7️⃣ - Best of 7", "Create a Best of 7 Scrim"];
    }

    async queueOption4mans() {
        return ["🔠 - 4mans", "Create a 4mans-style scrim. This option works for both 2s and 3s."];
    }

    async getInitEmbed() {
        const embed = new MessageEmbed()
            .setColor(await this.defaultColor())
            .setThumbnail(await this.logoUrl())
            .setTitle(await this.initTitle())
            .setDescription("Initializing, please wait...");
        return embed;
    }

    async setupInitEmbed(message: Message) {
        for (let reaction of await this.reactions()) {
            await message.react(reaction);
        }
        return;
    }

    async getQueueEmbed() {
        const embed = new MessageEmbed()
            .setColor(await this.defaultColor())
            .setThumbnail(await this.logoUrl())
            .setTitle(await this.initTitle())
            .setDescription(await this.queueDescription())
            .addField((await this.queueOptionDoubles())[0], (await this.queueOptionDoubles())[1])
            .addField((await this.queueOptionStandard())[0], (await this.queueOptionStandard())[1])
            .addField((await this.queueOptionBo5())[0], (await this.queueOptionBo5())[1])
            .addField((await this.queueOptionBo7())[0], (await this.queueOptionBo7())[1])
            .addField((await this.queueOption4mans())[0], (await this.queueOption4mans())[1]);
        return embed;
    }

    async initializeStartScrim(message: Message) {
        const embedMessage = await message.reply(await this.getInitEmbed());
        await this.setupInitEmbed(embedMessage);
        await embedMessage.edit(await this.getQueueEmbed());
        return embedMessage;
    }
}