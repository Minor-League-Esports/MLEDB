import {injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import { Role } from "../../models/db/Enums/Role";
import {LeagueEmojis, TeamEmojis} from "../../models/internal/Emojis";


export interface LeagueMetaInfo {
    color:string;
    badge:string;
}

export type LeagueMetaInfos = {
    [key in League]: LeagueMetaInfo;
};


export interface IBrandingService {
    getMLELogoLink(): Promise<string>;
    getColorByLeague(leagueName: League): Promise<string>;
    getMLEColors(): Promise<string>;
    getLeagueBadge(leagueName: League): Promise <string>;
    getRandomFooter(): Promise<string>;
    toProperCase(input:string): Promise<string>;
    teamSyntax(input:string): Promise<string>;
    roleSyntax(input:string): Promise<string>;
    toLeagueEmoji(input:string): Promise<string>;
    toTeamEmoji(input:string): Promise<string>;
}

@injectable()
export class BrandingService implements IBrandingService {
    leagueMeta: LeagueMetaInfos;
    footer = ["JUSTIIIN. JUUUSTIIIIIIN.",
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
        "You're gonna have to give me a sec..."
    ]
    constructor() {
        this.leagueMeta =
        {
            [League.UNKNOWN]:{color: "#C2C2C2", badge:"https://i.imgur.com/6anH1sI.png"},
            [League.FOUNDATION]: {color: "#4EBEEC", badge:"https://i.imgur.com/309BXja.png"},
            [League.ACADEMY]:{color: "#0085fa", badge:"https://i.imgur.com/6WAJR4f.png"},
            [League.CHAMPION]:{color: "#7E55CE", badge:"https://i.imgur.com/fstWYDV.png"},
            [League.MASTER]:{color: "#d10056", badge:"https://i.imgur.com/P09DO4i.png"},
            [League.PREMIER]:{color: "#E2B22D", badge:"https://i.imgur.com/mtiIj3f.png"}
        };

    }
    async getColorByLeague(leagueName: League): Promise<string> {
        return (this.leagueMeta)[leagueName].color;
    }

    async getLeagueBadge(leagueName: League): Promise<string> {
        return (this.leagueMeta)[leagueName].badge;
    }

    async getMLELogoLink(): Promise<string> {
        return (this.leagueMeta)[League.UNKNOWN].badge;
    }

    async getMLEColors(): Promise<string> {
        return (this.leagueMeta)[League.UNKNOWN].color;
    }

    async getRandomFooter(): Promise<string> {
        return (this.footer)[Math.floor(Math.random()*this.footer.length)];
    }

    async teamSyntax(input: string): Promise<string> {
        if(input == "WW"){
            return "Wavier Wire";
        }
        if(input == "FA"){
            return "Free Agent";
        } else {
            return this.toProperCase(input);
        }
    }

    async roleSyntax(input: string): Promise<string> {
        // Get the string values of the Role enum
        const values: string[] = Object.keys(Role).map(key => Role[key as keyof typeof Role]);
        if(values.includes(input)){
            if(input === "NONE"){
                return "None";
            }
            const role = await this.toProperCase(input.slice(0,input.length-1));
            const letter = input.slice(input.length-1);
            return `${role} ${letter}`;
        } else {
            // this should never happen
            return this.toProperCase(input);
        }
    }

    async toProperCase(input: string): Promise<string> {
        return input.replace(/\w\S*/g, function(txt){return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();});
    }


    /**
     * Takes string and compares to League names
     * Returns string for Discord Emoji of league with that name
     * Case Insensitive, Takes FullName and Abbreviations
     * League Emojis in Emoji.ts
     * @param input
     */

    async toLeagueEmoji(input: string): Promise<string> {
        console.log("toLeagueEmoji has received" + input);
        input = input.toUpperCase();
        if (["FL", "FOUNDATION", "FOUNDATION LEAGUE"].indexOf(input) >=0){
            return LeagueEmojis.FL_EM.toString();
        }
        else if (["AL", "ACADEMY", "ACADEMY LEAGUE"].indexOf(input) >=0) {
            return LeagueEmojis.AL_EM.toString();
        }
        else if (["CL", "CHAMPION", "CHAMPION LEAGUE"].indexOf(input) >=0){
            return LeagueEmojis.CL_EM.toString();
        }
        else if (["ML", "MASTER", "MASTER LEAGUE"].indexOf(input)>=0) {
            return LeagueEmojis.ML_EM.toString();
        }
        else if (["PL", "PREMIER", "PREMIER LEAGUE"].indexOf(input) >=0){
            return LeagueEmojis.PL_EM.toString();
        }
        else {
            return "";
        }
    }

    /**
     * Takes string and compares string to team names
     * Returns string for Discord to pull emoji of that team name
     * Case Insensitive
     * Team Emojis in Emoji.ts
     * @param input
     */
    async toTeamEmoji(input: string): Promise<string>{
        input = input.toUpperCase();
        if (["AVIATOR", "AVIATORS"].indexOf(input) >=0){
            return TeamEmojis.AVIATORS_EM.toString();
        }
        else if (["BEAR", "BEARS"].indexOf(input) >=0){
            return TeamEmojis.BEARS_EM.toString();
        }
        else if (["BLIZZARD", "BLIZARD"].indexOf(input) >=0){
            return TeamEmojis.BLIZZARD_EM.toString();
        }
        else if (["BULLS", "BULL"].indexOf(input) >=0){
            return TeamEmojis.BULLS_EM.toString();
        }
        else if (["THE BEST TEAM", "COMETS"].indexOf(input) >=0){
            return TeamEmojis.COMETS_EM.toString();
        }
        else if (["DEMO", "DEMOS", "DEMOLITION"].indexOf(input) >=0){
            return TeamEmojis.DEMOLITION_EM.toString();
        }
        else if (["DODGERS", "DODGER", "TEAM WITH THE WORST NAME"].indexOf(input) >=0){
            return TeamEmojis.DODGERS_EM.toString();
        }
        else if (["DUCK", "DUCKS", "GOOSE"].indexOf(input) >=0){
            return TeamEmojis.DUCKS_EM.toString();
        }
        else if (["ECLIPSE", "TOTAL ECLIPSE OF MY HEART"].indexOf(input) >=0){
            return TeamEmojis.ECLIPSE_EM.toString();
        }
        else if (["ELITE", "1337", "TEAM PRESUMPTION"].indexOf(input) >=0){
            return TeamEmojis.ELITE_EM.toString();
        }
        else if (["EXPRESS" || "CHOO CHOO" || "THE TEAM THAT CAN THE TEAM THAT CAN"].indexOf(input) >=0){
            return TeamEmojis.EXPRESS_EM.toString();
        }
        else if(["FREE AGENT", "FA", "WILLIAM WALLACE"].indexOf(input) >= 0){
            return TeamEmojis.FREEAGENT_EM.toString();
        }
        else if (["FLAMES", "FLAMEZ", "THATS HOT - PARIS HILTON"].indexOf(input) >=0){
            return TeamEmojis.FLAMES_EM.toString();
        }
        else if (["FOXES", "FOX", "MEGAN", "FABULOUS MR."].indexOf(input) >=0){
            return TeamEmojis.FOXES_EM.toString();
        }
        else if (["HAWKS", "HAWK"].indexOf(input) >=0){
            return TeamEmojis.HAWKS_EM.toString();
        }
        else if (["HIVE", "HIVES", "BZZZZ"].indexOf(input) >=0){
            return TeamEmojis.HIVE_EM.toString();
        }
        else if (["HURRICANES", "KATRINA", "CANES"].indexOf(input) >=0){
            return TeamEmojis.HURRICANES_EM.toString();
        }
        else if (["JETS", "PLANES", "NOT SHARKS"].indexOf(input) >=0){
            return TeamEmojis.JETS_EM.toString();
        }
        else if (["KNIGHTS", "NIGHTS", "KNIGHT"].indexOf(input) >=0){
            return TeamEmojis.KNIGHTS_EM.toString();
        }
        else if (["LIGHTNING", "NOT THUNDER", "ZZZTT OWWW"].indexOf(input) >=0){
            return TeamEmojis.LIGHTNING_EM.toString();
        }
        else if (["OUTLAWS", "NON-LAW ABIDING CITIZENS", "BANDITS", "POLITICIANS"].indexOf(input) >=0){
            return TeamEmojis.OUTLAWS_EM.toString();
        }
        else if (["PANDAS", "PANDA"].indexOf(input) >=0){
            return TeamEmojis.PANDAS_EM.toString();
        }
        else if (["PIRATES", "WATER-TYPE OUTLAWS"].indexOf(input) >=0){
            return TeamEmojis.PIRATES_EM.toString();
        }
        else if (["PUFFINS", "PUFFIN", "PASSIN"].indexOf(input) >=0){
            return TeamEmojis.PUFFINS_EM.toString();
        }
        else if (["RHINOS", "RHINO", "UGLY UNICORNS"].indexOf(input) >=0){
            return TeamEmojis.RHINOS_EM.toString();
        }
        else if (["SABRES", "BIG CATS", "NOT SWORDS"].indexOf(input) >=0){
            return TeamEmojis.SABRES_EM.toString();
        }
        else if (["SHADOW", "DARKNESS"].indexOf(input) >=0){
            return TeamEmojis.SHADOW_EM.toString();
        }
        else if (["SHARKS", "NOT JETS", "DENTISTS OF THE SEA"].indexOf(input) >=0){
            return TeamEmojis.SHARKS_EM.toString();
        }
        else if(["SPARTANS", "ROMAN CITIZEN", "THE MIGHTY BESANDALED"].indexOf(input) >=0){
            return TeamEmojis.SPARTANS_EM.toString();
        }
        else if (["SPECTRE", "GHOSTS", "OooOOOOOooOOo"].indexOf(input) >=0){
            return TeamEmojis.SPECTRE_EM.toString();
        }
        else if (["TYRANTS", "DINOSAURS", "JURASSIC PARK REJECTS"].indexOf(input) >=0){
            return TeamEmojis.TYRANTS_EM.toString();
        }
        else if (["WIZARDS", "GANDALF", "HARRY", "FIZBAN THE FABULOUS"].indexOf(input) >=0){
            return TeamEmojis.WIZARDS_EM.toString();
        }
        else if (["WOLVES", "DOGGO 1.0", "BALL CHASERS"].indexOf(input) >=0){
            return TeamEmojis.WOLVES_EM.toString();
        }
        else return "";
    }
}
