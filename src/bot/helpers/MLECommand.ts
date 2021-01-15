import {CommandMessage} from "@typeit/discord";

export function MLECommand(errorMsg = "Sorry, we've encountered an error"): CallableFunction {
    return (target: any, key: any, descriptor: any) => {
        const method = descriptor.value;
        descriptor.value = async function (...args: any[]) {
            const message: CommandMessage = <CommandMessage>args[0];
            message.channel.startTyping();
            try {
                const result = await method.apply(this, args);
                await message.channel.stopTyping();
                return result;
            } catch (e) {
                await message.reply(errorMsg);
                console.log(e);
            }
            await message.channel.stopTyping();
        };
        return descriptor;
    };
}
