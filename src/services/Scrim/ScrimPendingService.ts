import {MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {modeToString} from "../../models/db/Enums/Mode";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {scrimTypeToString} from "../../models/internal/Scrim/ScrimType";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";

export interface IScrimPendingService {
    getEmbedFieldCurrentOptions(scrim: Scrim): Promise<[string, string]>;

    getEmbedFieldPlayers(scrim: Scrim): Promise<[string, string, boolean]>;

    getEmbedFieldTeamBlue(scrim: Scrim): Promise<[string, string, boolean]>;

    getEmbedFieldTeamOrange(scrim: Scrim): Promise<[string, string, boolean]>;

    getEmbedFieldLobbyInfo(scrim: Scrim): Promise<[string, string]>;

    getEmbedFieldLobbyInstructions(): Promise<[string, string]>;

    getEmbedFieldRequestName(): Promise<[string, string]>;

    getEmbedFieldRequestPass(): Promise<[string, string]>;

    getEmbedFieldConfirmation(): Promise<[string, string]>;

    getLobbyPendingEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getLobbyCollectionEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getLobbyInfoEmbed(scrim: Scrim): Promise<MessageEmbed>;

    getPendingEmbed(scrim: Scrim): Promise<MessageEmbed>;
}

@injectable()
export class ScrimPendingService implements IScrimPendingService { 
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ScrimInteralService) scrimService: IScrimInternalService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;

    async getEmbedFieldCurrentOptions(scrim: Scrim): Promise<[string, string]> {
        return [
            "Current Settings",
            `\`Format  :\` **${scrimTypeToString(scrim.scrimType)}**
            \`Mode    :\` **${modeToString(scrim.mode)}**
            \`Games   :\` **${await this.scrimService.getNumGames(scrim)}**`
        ];
    }

    async getEmbedFieldPlayers(scrim: Scrim): Promise<[string, string, boolean]> {
        return [
            "Players",
            (await this.scrimService.getPlayers(scrim)).map(p => p.name).sort().join("\n"),
            true
        ];
    }

    async getEmbedFieldTeamBlue(scrim: Scrim): Promise<[string, string, boolean]> {
        return [
            "Blue Team",
            (await this.scrimService.getTeamBlue(scrim)).map(p => p.name).sort().join("\n") as string,
            true
        ];
    }

    async getEmbedFieldTeamOrange(scrim: Scrim): Promise<[string, string, boolean]> {
        return [
            "Orange Team",
            (await this.scrimService.getTeamOrange(scrim)).map(p => p.name).sort().join("\n") as string,
            true
        ];
    }

    async getEmbedFieldLobbyInfo(scrim: Scrim): Promise<[string, string]> {
        return [
            "Lobby Information",
            `\`Name:\` **${scrim.lobbyName || "NOT_SET"}**
            \`Pass:\` **${scrim.lobbyPass || "NOT_SET"}**`
        ];
    }

    async getEmbedFieldLobbyInstructions(): Promise<[string, string]> {
        return [
            "Please create the lobby in-game for your scrim.",
            "You will now be prompted for the lobby name and password."
        ];
    }

    async getEmbedFieldRequestName(): Promise<[string, string]> {
        return [
            "Please enter the **name** of the lobby...",
            "\u200b"
        ];
    }

    async getEmbedFieldRequestPass(): Promise<[string, string]> {
        return [
            "Please enter the **password** of the lobby...",
            "\u200b"
        ];
    }

    async getEmbedFieldConfirmation(): Promise<[string, string]> {
        return [
            "Please verify that the lobby information here is correct.",
            "Send `(y/n)` to continue."
        ];
    }

    async getLobbyPendingEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setTitle("Waiting for lobby info...")
            .setDescription("Somebody is setting up the lobby, you will be DMed the info shortly.")
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp();
        return embed;
    }

    async getLobbyCollectionEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .addField(...(await this.getEmbedFieldLobbyInfo(scrim)))
            .addField(...(await this.getEmbedFieldLobbyInstructions()))
            .addField("\u200b", "\u200b");
        
        if (!scrim.lobbyName) { 
            embed.addField(...(await this.getEmbedFieldRequestName()));
            return embed;
        }

        if (!scrim.lobbyPass) {
            embed.addField(...(await this.getEmbedFieldRequestPass()));
            return embed;
        }
        
        return embed.addField(...(await this.getEmbedFieldConfirmation()));
    }

    async getLobbyInfoEmbed(scrim: Scrim): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setTitle("Please join the lobby now.")
            .setDescription(`When the scrim is finished, please ensure somebody uploads replays to ${await this.scrimChannelService.getReportChannel()}.`)
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPlayers(scrim)))
            .addField(...(await this.getEmbedFieldTeamBlue(scrim)))
            .addField(...(await this.getEmbedFieldTeamOrange(scrim)))
            .addField(...(await this.getEmbedFieldLobbyInfo(scrim)));
        return embed;
    }

    async getPendingEmbed(scrim: Scrim): Promise<MessageEmbed> { 
        const embed = new MessageEmbed()
            .setTitle("Awaiting results...")
            .setColor(await this.brandingService.getColorByLeague((await this.scrimService.getAuthor(scrim)).league))
            .setThumbnail(await this.brandingService.getLeagueBadge((await this.scrimService.getAuthor(scrim)).league))
            .setFooter(await this.brandingService.getRandomFooter())
            .setTimestamp()
            .addField(...(await this.getEmbedFieldCurrentOptions(scrim)))
            .addField(...(await this.getEmbedFieldPlayers(scrim)))
            .addField(...(await this.getEmbedFieldTeamBlue(scrim)))
            .addField(...(await this.getEmbedFieldTeamOrange(scrim)));
        return embed;
    }
}