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
    }

    scrimType: ScrimType;
    author: Player;
    mode: Mode;
    players: Array<Player>;
    createdTime: Date;
    numGames: number;
    teamBlue: Array<Player>;
    teamOrange: Array<Player>;

    _status: ScrimStatus;
    get status(): ScrimStatus { 
        return this._status;
    }
    set status(status: ScrimStatus) {
        this._status = status;

        switch (status) { 
            case ScrimStatus.CREATED:
                this.createdTime = new Date();
                break;
            
            case ScrimStatus.FULL:
                this.setTeams();
                break;
            
            case ScrimStatus.IN_PROGRESS:
                break;
            
            case ScrimStatus.DONE:
                break;
        }
    }

    _lobbyName: string;
    get lobbyName(): string {
        return this._lobbyName;
    }
    set lobbyName(name: string) {
        this._lobbyName = name;
    }

    _lobbyPass: string;
    get lobbyPass(): string {
        return this._lobbyPass;
    }
    set lobbyPass(pass: string) {
        this._lobbyPass = pass;
    }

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

    shufflePlayers = (): void => {
        const arr = this.players.splice(0);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        this.players = arr;
    }

    setTeams = (): void => {
        switch (this.scrimType) {
            // TODO: these types should all have their own generation methods
            case ScrimType.CASUAL:
            case ScrimType.COMPETITIVE:
            case ScrimType.ROUND_ROBIN: {
                this.shufflePlayers();
                this.teamBlue = this.players.slice(0, modeToInt(this.mode));
                this.teamOrange = this.players.slice(modeToInt(this.mode));
                break;
            }
        }
        return;
    }
}