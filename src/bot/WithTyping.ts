import {CommandMessage} from "@typeit/discord";

export function WithTyping(): CallableFunction {
    return (target: any, key: any, descriptor: any) => {
        const method = descriptor.value;
        descriptor.value = async function () {
            const message: CommandMessage = <CommandMessage>arguments[0];
            message.channel.startTyping();
            const result = await method.apply(null, arguments);
            await message.channel.stopTyping();
            return result;

        }
        return descriptor;
    }
}
