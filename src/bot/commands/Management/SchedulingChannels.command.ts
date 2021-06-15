import { Client, Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { CategoryChannel, OverwriteResolvable, Role, Snowflake } from "discord.js";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { Team } from "../../../models/db/Team/Team.type";
import { ILogService } from "../../../services/Log/LogService";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { lazyInject } from "../../../services/inversify.config";
import { IMatchService } from "../../../services/Match/MatchService";
import { ISchedulingChannelService } from "../../../services/SchedulingChannelService/SchedulingChannelService";
import { ISeasonService } from "../../../services/Season/SeasonService";
import { ITeamService } from "../../../services/Team/TeamService";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MLECommand } from "../../helpers/MLECommand";

export abstract class SchedulingCommand {
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.MatchService) matchService: IMatchService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.SeasonService) seasonService: ISeasonService;
    @lazyInject(TYPES.SchedulingChannelService)
    schedulingChannelService: ISchedulingChannelService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    overwritesBot(): Array<OverwriteResolvable> {
        return [
            {
                id: this.discordClient.user?.id as Snowflake,
                allow: ["MANAGE_CHANNELS", "VIEW_CHANNEL", "SEND_MESSAGES"],
            },
        ];
    }

    overwritesEveryone(command: CommandMessage): Array<OverwriteResolvable> {
        return [
            {
                id: command.guild?.id as Snowflake,
                deny: ["VIEW_CHANNEL"],
            },
        ];
    }

    overwritesTeam(command: CommandMessage, team: Team): Array<OverwriteResolvable> {
        return [
            {
                id: command.guild?.roles.cache.find(r => r.name === team.name) as Role,
                allow: ["SEND_MESSAGES", "VIEW_CHANNEL"],
            },
        ];
    }

    getCategoryName(matchNum: number): string {
        return `Match ${matchNum}`;
    }

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    @Command("generateschedulingchannels :season")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Generate scheduling channels in the LO server",
        documentation: {
            verboseDescription:
                "Generate scheduling a scheduling channel for each match in the season with proper team names and permissions",
            args: {
                season: "The season for which to generate scheduling channels",
            },
        },
    })
    @MLECommand()
    async generate(command: CommandMessage) {
        if (command.args["season"] === undefined || isNaN(Number(command.args["season"]))) {
            await command.reply("You must provide a season number.");
            return;
        }

        const seasonNumber = Number(command.args["season"]);
        const seasonMatches = (
            await this.matchService.getAllMatches(["season", "fixtures.home", "fixtures.away"])
        ).filter(match => match.season.seasonNumber === seasonNumber);
        seasonMatches.sort((a, b) => {
            return a.matchNumber - b.matchNumber;
        });

        for (const match of seasonMatches) {
            const categoryName = this.getCategoryName(match.matchNumber);
            const category = await command.guild?.channels.create(categoryName, {
                type: "category",
                permissionOverwrites: [...this.overwritesBot(), ...this.overwritesEveryone(command)],
            });

            for (const fixture of match.fixtures) {
                const channelName = `${fixture.home.callsign}-${fixture.away.callsign}`;
                const channel = await command.guild?.channels.create(channelName, {
                    type: "text",
                    parent: category,
                    permissionOverwrites: [
                        ...this.overwritesBot(),
                        ...this.overwritesTeam(command, fixture.home),
                        ...this.overwritesTeam(command, fixture.away),
                    ],
                });

                if (!channel)
                    throw new Error(
                        `Error creating scheduling channel for fixture with id=${fixture.id}, channelName=${channelName}`
                    );

                await this.fixtureService.updateFixture({ channelId: channel?.id }, fixture.id);

                await this.schedulingChannelService.sendInitialPinnedEmbed(fixture);
            }
        }

        await command.reply("Done!");
    }

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    @Command("deleteschedulingchannels :season")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Delete scheduling channels",
        documentation: {
            verboseDescription: "Delete scheduling channels",
            args: {
                season: "The season for which to delete schedling channels",
            },
        },
    })
    @MLECommand()
    async deleteChannels(command: CommandMessage): Promise<void> {
        if (!command.args["season"] || isNaN(Number(command.args["season"]))) {
            await command.reply("You must provide a season number.");
            return;
        }

        const seasonNumber = Number(command.args["season"]);
        const seasonMatches = (await this.matchService.getAllMatches(false)).filter(
            match => match.season.seasonNumber === seasonNumber
        );

        for (const match of seasonMatches) {
            const categoryName = this.getCategoryName(match.matchNumber);
            const category = command.guild?.channels.cache.find(
                channel => channel.type === "category" && channel.name === categoryName
            ) as CategoryChannel;
            if (!category) {
                continue;
            }
            for (const child of category.children) {
                if (child[1].deletable) {
                    await child[1].delete();
                }
            }
            if (category.deletable) {
                await category.delete();
            }
        }

        await command.reply("Done!");
    }

    @Command("updateSchedulingEmbeds :season")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Update the pinned bot embed containing scheduling information in all scheduling channels",
        documentation: {
            verboseDescription:
                "Update the pinned bot embed containing scheduling information in all scheduling channels. Use this to manually refresh the information displayed including match from/to, series scheduling, and series stream event information.",
            args: {
                season: "The season for which to force update pinned scheduling embeds",
            },
        },
    })
    @MLECommand()
    async updateSchedulingEmbeds(command: CommandMessage): Promise<void> {
        if (!command.args["season"] || isNaN(Number(command.args["season"]))) {
            await command.reply("You must provide a season number.");
            return;
        }

        const seasonNumber = Number(command.args["season"]);
        const season = await this.seasonService.getSeasonByNumber(seasonNumber);
        const matches = await season.matches.init();
        for (const match of matches) {
            const fixtures = await match.fixtures.init();
            for (const fixture of fixtures) {
                await fixture.series.init();

                await this.ls.log(
                    `Fixture:
  id        : ${fixture.id}
  home      : ${fixture.home.name}
  away      : ${fixture.away.name}
  channelId : ${fixture.channelId}`,
                    "Force updating pinned scheduling embed"
                );
                await this.schedulingChannelService.updatePinnedEmbed(fixture);
            }
        }
    }
}
