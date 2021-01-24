import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {CategoryChannel, OverwriteResolvable, Role, Snowflake} from "discord.js";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {modeToInt} from "../../../models/db/Enums/Mode";
import {Team} from "../../../models/db/Team/Team.type";
import {IFixtureService} from "../../../services/Fixture/FixtureService";
import {lazyInject} from "../../../services/inversify.config";
import {IMatchService} from "../../../services/Match/MatchService";
import {ISeasonService} from "../../../services/Season/SeasonService";
import {ITeamService} from "../../../services/Team/TeamService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class SchedulingCommand { 
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.MatchService) matchService: IMatchService;
    @lazyInject(TYPES.TeamService) teamService: ITeamService;
    @lazyInject(TYPES.SeasonService) seasonService: ISeasonService;

    overwritesBot(command: CommandMessage): Array<OverwriteResolvable> { 
        return [{
            id: command.guild?.roles.cache.find(r => r.name === "Riz's Bot") as Role,
            allow: ["MANAGE_CHANNELS", "VIEW_CHANNEL", "SEND_MESSAGES"]
        }];
    }

    overwritesEveryone(command: CommandMessage): Array<OverwriteResolvable> { 
        return [{
            id: command.guild?.id as Snowflake,
            deny: ["VIEW_CHANNEL"]
        }];
    }

    overwritesTeam(command: CommandMessage, team: Team): Array<OverwriteResolvable> {
        return [{
            id: command.guild?.roles.cache.find(r => r.name === team.name) as Role,
            allow: ["SEND_MESSAGES", "VIEW_CHANNEL"]
        }];
    }

    // TODO: Still need to map the IDs to their respective types
    // Match -> Category
    // Fixture -> Channel
    // Team -> Role

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    @Command("generate :season")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Generate scheduling channels for the LO server."
    })
    @MLECommand()
    async generate(command: CommandMessage) { 
        if (!command.args["season"] ||
            isNaN(Number(command.args["season"]))) { 
            await command.reply("You must provide a season number.");
            return;
        }

        const seasonNumber = Number(command.args["season"]);
        const seasonMatches = (await this.matchService.getAllMatches(true))
            .filter(match => match.season.seasonNumber === seasonNumber);
        seasonMatches.sort((a, b) => {return a.matchNumber - b.matchNumber;});

        for (const match of seasonMatches) {
            const categoryName = `Match ${match.matchNumber}`;
            const category = await command.guild?.channels.create(categoryName, {
                type: "category",
                permissionOverwrites: [
                    ...this.overwritesBot(command),
                    ...this.overwritesEveryone(command)
                ]
            });

            for (const fixture of match.fixtures) { 
                // TODO: Once the database is actually real with proper data, 
                // this IF should be unnecessary
                if (fixture.mode) {
                    const channelName = `${modeToInt(fixture.mode).toString()}s-${fixture.home.name}-${fixture.away.name}`;
                    await command.guild?.channels.create(channelName, {
                        type: "text",
                        parent: category,
                        permissionOverwrites: [
                            ...this.overwritesBot(command),
                            ...this.overwritesTeam(command, fixture.home),
                            ...this.overwritesTeam(command, fixture.away)
                        ]
                    });
                }
            }
        }

        await command.reply("Done!");
    }

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    @Command("deletechannels :season")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Make fixtures happen."
    })
    @MLECommand()
    async deleteChannels(command: CommandMessage): Promise<void> { 
        if (!command.args["season"] ||
            isNaN(Number(command.args["season"]))) {
            await command.reply("You must provide a season number.");
            return;
        }

        const seasonNumber = Number(command.args["season"]);
        const seasonMatches = (await this.matchService.getAllMatches(true))
            .filter(match => match.season.seasonNumber === seasonNumber);
        seasonMatches.sort((a, b) => {return a.matchNumber - b.matchNumber;});

        for (const match of seasonMatches) {
            const categoryName = `Match ${match.matchNumber}`;
            const category = command.guild?.channels.cache.find(channel =>
                channel.type === "category" && channel.name === categoryName
            ) as CategoryChannel;
            if (!category) {continue;}
            for (const child of category.children) { 
                if (child[1].deletable) {await child[1].delete();}
            }
            if (category.deletable) {await category.delete();}
        }

        await command.reply("Done!");
    }    

    // TODO: Delete this command, it's for testing. 
    // It's still here so I have a reference of how bad I fucked up adding this info to the database.

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    @Command("gtf")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Make fixtures happen."
    })
    @MLECommand()
    async generateTestFixtures(): Promise<void> { 
        // const date1 = new Date(+new Date() - 86400000);
        // const date2 = new Date();

        // console.log(await this.seasonService.createSeason({
        //     startDate: date1,
        //     endDate: date2
        // }));

        // await this.matchService.createMatch({
        //     from: date1,
        //     to: date2,
        //     isDoubleHeader: false,
        //     season: 4,
        //     matchNumber: 1
        // });
        // await this.matchService.createMatch({
        //     from: date1,
        //     to: date2,
        //     isDoubleHeader: false,
        //     season: 4,
        //     matchNumber: 2
        // });
        // await this.matchService.createMatch({
        //     from: date1,
        //     to: date2,
        //     isDoubleHeader: false,
        //     season: 4,
        //     matchNumber: 3
        // });

        // await this.fixtureService.createFixture({
        //     home: (await this.teamService.getTeamByName("bulls")).name,
        //     away: (await this.teamService.getTeamByName("elite")).name,
        //     match: 7,
        //     mode: Mode.DOUBLES
        // });

        // await this.fixtureService.createFixture({
        //     home: (await this.teamService.getTeamByName("dodgers")).name,
        //     away: (await this.teamService.getTeamByName("tyrants")).name,
        //     match: 7,
        //     mode: Mode.DOUBLES
        // });

        // await this.fixtureService.createFixture({
        //     home: (await this.teamService.getTeamByName("bulls")).name,
        //     away: (await this.teamService.getTeamByName("dodgers")).name,
        //     match: 8,
        //     mode: Mode.DOUBLES
        // });

        // await this.fixtureService.createFixture({
        //     home: (await this.teamService.getTeamByName("elite")).name,
        //     away: (await this.teamService.getTeamByName("tyrants")).name,
        //     match: 8,
        //     mode: Mode.DOUBLES
        // });

        // await this.fixtureService.createFixture({
        //     home: (await this.teamService.getTeamByName("bulls")).name,
        //     away: (await this.teamService.getTeamByName("tyrants")).name,
        //     match: 9,
        //     mode: Mode.DOUBLES
        // });

        // await this.fixtureService.createFixture({
        //     home: (await this.teamService.getTeamByName("elite")).name,
        //     away: (await this.teamService.getTeamByName("dodgers")).name,
        //     match: 9,
        //     mode: Mode.DOUBLES
        // });

        console.log(await this.fixtureService.getAllFixtures(true));
    }
}