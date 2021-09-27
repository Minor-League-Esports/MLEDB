"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrandingService = exports.Colors = void 0;
const inversify_1 = require("inversify");
const League_1 = require("../../models/db/Enums/League");
const Role_1 = require("../../models/db/Enums/Role");
const Emojis_1 = require("../../models/internal/Emojis");
const core_1 = require("@mikro-orm/core");
const types_1 = require("../types");
const TeamBranding_type_1 = require("../../models/db/TeamBranding/TeamBranding.type");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const moment_1 = __importDefault(require("moment"));
require("moment-timezone");
var Colors;
(function (Colors) {
    Colors["TWITCH_PURPLE"] = "#9147ff";
    Colors["GREEN"] = "#00ED14";
})(Colors = exports.Colors || (exports.Colors = {}));
let BrandingService = class BrandingService {
    constructor() {
        this.footer = ["JUSTIIIN. JUUUSTIIIIIIN.",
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
            "We are creatures of vibration."
        ];
    }
    async getColorByLeague(leagueName) {
        const leagueBranding = (await this.leagueBrandingService.getLeagueBranding({ league: leagueName.toString() }))[0];
        return leagueBranding.color;
    }
    async getLeagueBadge(leagueName) {
        const leagueBranding = (await this.leagueBrandingService.getLeagueBranding({ league: leagueName.toString() }))[0];
        return leagueBranding.badgeImgLink;
    }
    async getMLELogoLink() {
        const leagueBranding = (await this.leagueBrandingService.getLeagueBranding({ league: League_1.League.UNKNOWN.toString() }))[0];
        return leagueBranding.badgeImgLink;
    }
    async getMLEColors() {
        const leagueBranding = (await this.leagueBrandingService.getLeagueBranding({ league: League_1.League.UNKNOWN.toString() }))[0];
        return leagueBranding.color;
    }
    async getRandomFooter() {
        return (this.footer)[Math.floor(Math.random() * this.footer.length)];
    }
    async teamSyntax(input) {
        if (input == "WW") {
            return "Wavier Wire";
        }
        if (input == "FA") {
            return "Free Agent";
        }
        else {
            return this.toProperCase(input);
        }
    }
    async roleSyntax(input) {
        // Get the string values of the Role enum
        const values = Object.keys(Role_1.Role).map(key => Role_1.Role[key]);
        if (values.includes(input)) {
            if (input === "NONE") {
                return "None";
            }
            const role = await this.toProperCase(input.slice(0, input.length - 1));
            const letter = input.slice(input.length - 1);
            return `${role} ${letter}`;
        }
        else {
            // this should never happen
            return this.toProperCase(input);
        }
    }
    async toProperCase(input) {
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
    async toLeagueEmoji(input) {
        switch (input) {
            case League_1.League.FOUNDATION:
                return Emojis_1.LeagueEmoji.FOUNDATION;
            case League_1.League.ACADEMY:
                return Emojis_1.LeagueEmoji.ACADEMY;
            case League_1.League.CHAMPION:
                return Emojis_1.LeagueEmoji.CHAMPION;
            case League_1.League.MASTER:
                return Emojis_1.LeagueEmoji.MASTER;
            case League_1.League.PREMIER:
                return Emojis_1.LeagueEmoji.PREMIER;
            default:
                return Emojis_1.LeagueEmoji.UNKNOWN;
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
    async getTeamBranding(teamName, populate) {
        const special_teams = await this.teamService.getMetaTeams();
        if (!special_teams.some(t => t.name === teamName)) {
            return await this.orm.em.findOneOrFail(TeamBranding_type_1.TeamBranding, { team: { name: teamName } }, { populate });
        }
    }
    async getEmoji(teamName) {
        let str = Unicode_1.Unicode.MONEY_WITH_WINGS;
        const special_teams = await this.teamService.getMetaTeams();
        if (!special_teams.some(t => t.name === teamName)) {
            const tB = await this.getTeamBranding(teamName);
            if (tB && tB.discordEmojiId) {
                str = tB.discordEmojiId;
            }
        }
        return str;
    }
    async getDateTimeString(datetime) {
        return (0, moment_1.default)(datetime).tz("America/New_York").format("ddd, MMM Do, h:mma z").replace(/E[SD]T$/, "ET");
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], BrandingService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LeagueBrandingService),
    __metadata("design:type", Object)
], BrandingService.prototype, "leagueBrandingService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], BrandingService.prototype, "teamService", void 0);
BrandingService = __decorate([
    (0, inversify_1.injectable)()
], BrandingService);
exports.BrandingService = BrandingService;
