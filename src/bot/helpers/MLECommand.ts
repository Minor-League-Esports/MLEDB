import {CommandMessage} from "@typeit/discord";

export function MLECommand(errorMsg: string = "Sorry, we've encountered an error"): CallableFunction {
    return (target: any, key: any, descriptor: any) => {
        const method = descriptor.value;
        descriptor.value = async function () {
            const message: CommandMessage = <CommandMessage>arguments[0];
            message.channel.startTyping();
            try {
                const result = await method.apply(this, arguments);
                await message.channel.stopTyping();
                return result;
            } catch (e) {
                await message.reply(errorMsg);
                console.log(e);
            }
            await message.channel.stopTyping();
        }
        return descriptor;
    }
}
