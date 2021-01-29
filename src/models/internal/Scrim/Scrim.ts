import { ScrimType } from "./ScrimType";
import { ScrimStatus } from "./ScrimStatus";
import { Player } from "../../db/Player/Player.type";
import { Mode, modeToInt } from "../../db/Enums/Mode";

export class Scrim {
    constructor(player: Player) {
        // TODO: Would be neat if each player could pick their own personal default settings
        this.scrimType = ScrimType.CASUAL;
        this.author = player;
        this.mode = Mode.DOUBLES;
        this.players = [player];
        this.numGames = 5;
        this.lobbyInfo = {user: undefined, pass: undefined};
        this.teams = {blue: undefined, orange: undefined};
    }

    scrimType: ScrimType;
    status: ScrimStatus;
    author: Player;
    mode: Mode;
    players: Array<Player>;
    createdTime: Date;
    numGames: number;
    lobbyInfo: {user?: string, pass?: string};
    teams: {blue?: Array<Player>, orange?: Array<Player>};

    isPlayerQueued = (player: Player): boolean => {
        console.log(`You checked to see if ${player.name} is already queued.`);
        return !!this.players.find(e => e.mleid === player.mleid);
    }

    addPlayer = (player: Player): boolean => {
        if (!(this.isPlayerQueued(player)) &&
            !(this.isFull())) {
            this.players.push(player);
            return true;
        }
        return false;
    }

    removePlayer = (player: Player): boolean => {
        if (this.isPlayerQueued(player)) {
            this.players.splice(this.players.indexOf(player), 1);
            return true;
        }
        return false;
    }

    getNumGames = (): number => {
        switch (this.scrimType) {
            case ScrimType.ROUND_ROBIN:
                switch (this.mode) {
                    case Mode.STANDARD:
                        return 4;

                    case Mode.SOLO:
                    case Mode.DOUBLES:
                    default:
                        return 3;
                }

            case ScrimType.CASUAL:
            case ScrimType.COMPETITIVE:
            default:
                return this.numGames;
        }
    }

    getNumSpots = (): number => {
        return modeToInt(this.mode) * 2;
    }

    spotsRemaining = (): number => {
        return this.getNumSpots() - this.players.length;
    }

    isFull = (): boolean => {
        return this.spotsRemaining() <= 0;
    }

    isEmpty = (): boolean => {
        return this.getNumSpots() === this.spotsRemaining();
    }

    setLobbyName = (name: string): void => {
        this.lobbyInfo.user = name;
    }

    setLobbyPass = (pass: string): void => {
        this.lobbyInfo.pass = pass;
    }

    getTeamBlue = (): Array<Player> | undefined => {return this.teams.blue;}
    setTeamBlue = (array: Array<Player>): void => {
        this.teams.blue = array;
    }

    getTeamOrange = (): Array<Player> | undefined => {return this.teams.orange;}
    setTeamOrange = (array: Array<Player>): void => {
        this.teams.orange = array;
    }

    shufflePlayers = async (): Promise<void> => {
        const arr = this.players.splice(0);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        this.players = arr;
    }
}