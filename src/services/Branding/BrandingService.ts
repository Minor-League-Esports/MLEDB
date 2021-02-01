import {injectable} from "inversify";
import {League} from "../../models/db/Enums/League";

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
    roleSyntax(input:string): Promise<string>;
    toReadableDateTimeString(input: Date): Promise<string>;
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
        "Ping Maple if you see this",
        "There is one horse in one horse",
        "Healthcare is a human right",
        "gg"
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

    async roleSyntax(input: string): Promise<string> {
        if(input === "FA"){
            return "Free Agent";
        }
        else if(input === "WW"){
            return "Waiver Wire";
        }
        else {
            const role = await this.toProperCase(input.slice(0,input.length-1));
            const letter = input.slice(input.length-1);
            return `${role} ${letter}`;
        }
    }

    async toProperCase(input: string): Promise<string> {
        return input.replace(/\w\S*/g, function(txt){return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();});
    }

    async toReadableDateTimeString(input: Date): Promise<string> {
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const weekdays = ["Sun", "Mon", "Tues", "Wed", "Thur", "Fri", "Sat"];
    
        const weekday = weekdays[input.getDay()];
        const month = months[input.getMonth()];
        const date = input.getDate();
        let hours = input.getHours() % 12;
        if (hours === 0) hours = 12;
        const minutes = input.getMinutes();
        const ampm = input.getHours() >= 12 ? "AM" : "PM";
        return `${weekday}, ${month} ${date} @ ${hours}:${minutes}${ampm} ET`;
    }

}
