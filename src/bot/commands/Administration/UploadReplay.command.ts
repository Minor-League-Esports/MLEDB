import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MessageAttachment } from "discord.js";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { RootBallchasingGroup } from "../../../models/db/Enums/RootBallchasingGroup";
import { lazyInject } from "../../../services/inversify.config";
import { IReplayFileService, ReplayFileUploadDatas } from "../../../services/ReplayFile/ReplayFileService";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";
import { MLECommand } from "../../helpers/MLECommand";

export abstract class FixPlatformIdsCommand {
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    
    @Command("uploadReplay :type")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: ""
        }
    })
    @MLECommand()
    async uploadReplay(command: CommandMessage): Promise<void> {

        const {type} = command.args;

        if (!type) {
            await command.reply(`Type is missing, please use format \`!uploadReplay [type]\` with a replay attached to your message.`)
            return;
        }

        const typeEnum = type as RootBallchasingGroup;

        let uploadResult: ReplayFileUploadDatas;

        if (command.attachments.size) {
            const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
            const attachment: MessageAttachment = command.attachments.array()[0];
            const isReplay = attachment.name?.endsWith(".replay");
            if (!isReplay) await command.reply("That does not appear to be a valid replay file.");
            if (attachment && attachment.name) {
                await command.react("✅");
                await command.reply(`Uploading replay:
\`\`\`
url       : ${attachment.url}
directory : ${directory}
name      : ${attachment.name}
size      : ${attachment.size}
type      : ${typeEnum}
\`\`\`
`);
                uploadResult = await this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size, typeEnum);
                await command.reply("Done uploading.");

                await command.reply(`Done uploading:
\`\`\`
cdn url         : ${uploadResult.cdn}
ballchasing url : ${uploadResult.ballchasing}
\`\`\``
);

                if (uploadResult.ballchasing.location) {
                    await command.reply("Upload successful.")
                    return;
                } else {
                    await command.reply("I have encountered an error.");
                    return;
                }
            }
        } else {
            await command.reply("Please attach a replay.");
            return;
        }

    }
}