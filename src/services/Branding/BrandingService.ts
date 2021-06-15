import { inject, injectable } from "inversify";
import { League } from "../../models/db/Enums/League";
import { Role } from "../../models/db/Enums/Role";
import { LeagueEmoji } from "../../models/internal/Emojis";
import { MikroORM, Populate } from "@mikro-orm/core";
import { TYPES } from "../types";
import { TeamBranding } from "../../models/db/TeamBranding/TeamBranding.type";
import { Unicode } from "../../models/db/Enums/Unicode";
import { ILeagueBrandingService } from "../LeagueBranding/LeagueBrandingService";
import moment from "moment";
import "moment-timezone";
import { ITeamService } from "../Team/TeamService";

export interface LeagueMetaInfo {
    color: string;
    badge: string;
}

export type LeagueMetaInfos = {
    [key in League]: LeagueMetaInfo;
};

export enum Colors {
    TWITCH_PURPLE = "#9147ff",
    GREEN = "#00ED14",
}

export interface IBrandingService {
    getMLELogoLink(): Promise<string>;

    getColorByLeague(leagueName: League): Promise<string>;

    getMLEColors(): Promise<string>;

    getLeagueBadge(leagueName: League): Promise<string>;

    getRandomFooter(): Promise<string>;

    toProperCase(input: string): Promise<string>;

    teamSyntax(input: string): Promise<string>;

    roleSyntax(input: string): Promise<string>;

    toLeagueEmoji(league: League): Promise<LeagueEmoji>;

    getTeamBranding(teamName: string): Promise<TeamBranding | undefined>;

    getEmoji(teamName: string): Promise<string>;

    getDateTimeString(datetime: Date): Promise<string>;
}

@injectable()
export class BrandingService implements IBrandingService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.LeagueBrandingService)
    leagueBrandingService: ILeagueBrandingService;
    @inject(TYPES.TeamService) teamService: ITeamService;

    leagueMeta: LeagueMetaInfos;
    footer = [
        "JUSTIIIN. JUUUSTIIIIIIN.",
        "THIS IS ROCKET LEAGUE.",
        "They stay alive! We go to game five.",
        "Remkoe the first one there... A great goal by Remkoe!",
        "Deevoooo!",
        "Squishy to the ceiling — he puts it through!",
        "The Kuxir pinch, the man is a legend!",
        "Fairy Peak! He's carrying it, the goal line, he scored it!",
        "All yours.",
        "Calculated.",
        "Centering.",
        "Everybody dance!",
        "Go for it!",
        "Great clear!",
        "Great pass!",
        "Holy cow!",
        "I got it!",
        "In position.",
        "Incoming!",
        "My bad...",
        "My fault.",
        "Need boost!",
        "Nice block!",
        "Nice moves.",
        "Nice one!",
        "Nice shot!",
        "No way!",
        "Noooo!",
        "OMG!",
        "Okay.",
        "One. More. Game.",
        "Oops!",
        "Rematch!",
        "S#@%!",
        "Savage!",
        "Siiiick!",
        "Sorry!",
        "Thanks!",
        "That was fun!",
        "Well played.",
        "What a game!",
        "What a play!",
        "What a save!",
        "Whew.",
        "Whoops...",
        "There is one horse in one horse",
        "Healthcare is a human right",
        "gg",
        "Dewwepllpmemtn tweakm is wooking fow mow bewa tewers uwu",
        "Bunger.",
        "Free Sleeg",
        "See ball hit ball. Boost > Ball",
        "Wait...What's that? That's Kunics Flying backward. It's a double touch into your own net. BOONICS!",
        "Plus ultra!",
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "You're Awesome and amazing.",
        "Chat disabled for 3 second(s).",
        "What the flip-reset did you just half-flipping say about me, you little Plat? I’ll have you know I graduated top of my rank in the Grand Champ, and I have over 300 confirmed demos.",
        "Sleegi's bathwater is only costs $99.99!",
        "Ready for take off, enjoy the flight.",
        "I’ll hit the brakes, he’ll fly right by",
        "Faking. Faking. Faking.",
        "Slippery Sleegi",
        "If you see this, @adi in MLE general.",
        "Hey! You! I'm stuck in here! Send help!",
        "Working my way to Bronze!",
        "Did you ever hear the Tragedy of Darth Plagueis the wise? I thought not. It's not a story the Jedi would tell you. It's a Sith legend. Darth Plagueis was a Dark Lord of the Sith, he flip reset at will",
        "Only the cheeziest of cheez's can out pizza the hut.",
        "It's big brain time",
        "“And I suggest you let that one marinate.”",
        "Please release me from this prison that is EMILIO.",
        "Flip resets are temporary, replays are forever.",
        "What do you need?",
        "Roses are red, Violets are blue, inputting stats...., beep bop bop boop",
        "You miss 100% of the shots you let your teammate take",
        "MLE League Ops is the best!",
        "Trans Rights!",
        "Fool me once, strike one. Fool me twice, strike three.",
        "According to all known laws of aviation, there is no way that a bee should be able to fly",
        "Gotta catch em' all!",
        "B++ was here",
        "Only Allstate can protect you from Mayhem like me",
        "Big Boy Bach",
        "Looks worse than it was",
        "“A shot straight to the Man! The Myth! The Legend! His teammates help him to his feet. No! They raise him for one more. He did it! Deathman scores! He ascended through the air like a defensive angel!”",
        "Lars is cute",
        "#ForGolden",
        "TrailBlaiser",
        "Quack, knitt was here!",
        "Hey guys, it's me, Soda",
        "Follow my twitter @rolo_johnson",
        "That Rexton guy? Absolute cutie patootie.",
        "The cake is a lie.",
        "There are no bugs, there are only unintended features.,",
        "¿Frij whare skej?",
        "Scrimmies!",
        "🦶🦶🦶🦶🦶🦶🦶🦶",
        "Underpromise, Overdeliver. Dev Team. (Check out #dev-team-app)",
        "EMILIO 💖 EMILIA",
        "Is your kid a baby goat?",
        "The Crucifixion of Morality is an image of sixty-nine horseshoe crab men and a alpaca. The alpaca is striking a menacing pose. The sixty-nine horseshoe crab men are burning.",
        "Excel is not a real database",
        "Nice roster, bro",
        "Riz drinks beanless coffee",
        "You're gonna have to give me a sec...",
        "Frij just got COCONUT MALLED! Share this with all your Frij to totally COCONUT MALL them.",
        "One shark.",
        "Two shark.",
        "Red shark.",
        "Blue shark.",
        "We are creatures of vibration.",
    ];

    async getColorByLeague(leagueName: League): Promise<string> {
        const leagueBranding = (
            await this.leagueBrandingService.getLeagueBranding({
                league: leagueName.toString(),
            })
        )[0];
        return leagueBranding.color;
    }

    async getLeagueBadge(leagueName: League): Promise<string> {
        const leagueBranding = (
            await this.leagueBrandingService.getLeagueBranding({
                league: leagueName.toString(),
            })
        )[0];
        return leagueBranding.badgeImgLink;
    }

    async getMLELogoLink(): Promise<string> {
        const leagueBranding = (
            await this.leagueBrandingService.getLeagueBranding({
                league: League.UNKNOWN.toString(),
            })
        )[0];
        return leagueBranding.badgeImgLink;
    }

    async getMLEColors(): Promise<string> {
        const leagueBranding = (
            await this.leagueBrandingService.getLeagueBranding({
                league: League.UNKNOWN.toString(),
            })
        )[0];
        return leagueBranding.color;
    }

    async getRandomFooter(): Promise<string> {
        return this.footer[Math.floor(Math.random() * this.footer.length)];
    }

    async teamSyntax(input: string): Promise<string> {
        if (input == "WW") {
            return "Wavier Wire";
        }
        if (input == "FA") {
            return "Free Agent";
        } else {
            return this.toProperCase(input);
        }
    }

    async roleSyntax(input: string): Promise<string> {
        // Get the string values of the Role enum
        const values: string[] = Object.keys(Role).map(key => Role[key as keyof typeof Role]);
        if (values.includes(input)) {
            if (input === "NONE") {
                return "None";
            }
            const role = await this.toProperCase(input.slice(0, input.length - 1));
            const letter = input.slice(input.length - 1);
            return `${role} ${letter}`;
        } else {
            // this should never happen
            return this.toProperCase(input);
        }
    }

    async toProperCase(input: string): Promise<string> {
        return input.replace(/\w\S*/g, function (txt) {
            return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
        });
    }

    /**
     * Takes string and compares to League names
     * Returns string for Discord Emoji of league with that name
     * Case Insensitive, Takes FullName and Abbreviations
     * League Emojis in Emoji.ts
     * @param input
     */

    async toLeagueEmoji(input: League): Promise<LeagueEmoji> {
        switch (input) {
            case League.FOUNDATION:
                return LeagueEmoji.FOUNDATION;
            case League.ACADEMY:
                return LeagueEmoji.ACADEMY;
            case League.CHAMPION:
                return LeagueEmoji.CHAMPION;
            case League.MASTER:
                return LeagueEmoji.MASTER;
            case League.PREMIER:
                return LeagueEmoji.PREMIER;
            default:
                return LeagueEmoji.UNKNOWN;
        }
    }

    /**
     * Takes string and compares string to team names
     * Returns string for Discord to pull emoji of that team name
     * Case Insensitive
     * Team Emojis in Emoji.ts
     * @param populate
     * @param teamName
     * @param populate
     */
    async getTeamBranding(teamName: string, populate?: Populate<TeamBranding>): Promise<TeamBranding | undefined> {
        const special_teams = await this.teamService.getMetaTeams();
        if (!special_teams.some(t => t.name === teamName)) {
            return await this.orm.em.findOneOrFail(TeamBranding, { team: { name: teamName } }, { populate });
        }
    }

    async getEmoji(teamName: string): Promise<string> {
        let str: string = Unicode.MONEY_WITH_WINGS;
        const special_teams = await this.teamService.getMetaTeams();
        if (!special_teams.some(t => t.name === teamName)) {
            const tB = await this.getTeamBranding(teamName);
            if (tB && tB.discordEmojiId) {
                str = tB.discordEmojiId;
            }
        }
        return str;
    }

    async getDateTimeString(datetime: Date): Promise<string> {
        return moment(datetime)
            .tz("America/New_York")
            .format("ddd, MMM Do, h:mma z")
            .replace(/E[SD]T$/, "ET");
    }
}
