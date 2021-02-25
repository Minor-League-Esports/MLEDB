import {Command, Guard, Infos, CommandMessage} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {League} from "../../../models/db/Enums/League";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";

// TODO: Delete this file during PR review, it's here so you can test the service easily
export abstract class EmbedTestingCommand {
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    @Command("embedtest")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Send a test embed for testing embeds with the embedtest command."
    })
    @MLECommand()
    async embedTest(command: CommandMessage): Promise<void> {
        await command.channel.send(await this.des.getEmbed({
            league: League.MASTER,
            desc: "a".repeat(3000),
            fields: [
                {
                    name: "This field is really long and might cut off other fields",
                    text: "b".repeat(2000)
                },
                {
                    name: "A field which is inline",
                    inline: true
                },
                {
                    text: "Another field that's inline",
                    inline: true
                },
                {
                    name: "A third inline field",
                    text: "This one has text! also it's priority is high so it should be up top even though I added it in the middle of the fields array",
                    inline: true,
                    priority: 50
                },
                {
                    name: "This field is even longer than the other long one",
                    text: "b".repeat(4000)
                },
                {
                    name: "oops I put two long bois in, that's okay though because the embed service auto-truncates stuff",
                    text: "c".repeat(4000),
                    inline: true
                },
                {
                    name: "lol I needed another field to hit the limit also now the long bois are inline ecks dee",
                    text: "d".repeat(320),
                    inline: true
                },
                {
                    name: "This field should be listed first",
                    text: "because its priority is the highest",
                    priority: 100
                }
            ]
        }));
    }
    @Command("embedtest2")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Send a test embed for testing embeds with the embedtest command."
    })
    @MLECommand()
    async embedTest2(command: CommandMessage): Promise<void> {
        await command.channel.send(await this.des.getGenericEmbed("Look at this generic embed", "literally one line of code\npretty cool", League.MASTER));
    }
}