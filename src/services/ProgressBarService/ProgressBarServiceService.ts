import {inject, injectable} from "inversify";
import { ILogService } from "../Log/LogService";
import { full } from "../Scrim/ScrimStates/Full.ScrimState";
import {TYPES} from "../types";

export interface IProgressBarServiceService {

    progressBar(i: number, length: number, barLength: number, startTime: Date): string;

}

@injectable()
export class ProgressBarServiceService implements IProgressBarServiceService {
    @inject(TYPES.LogService) ls: ILogService;

    progressBar(i: number, length: number, barLength: number, startTime: Date): string {
        try {
            const fullRatio = length === 0
                ? 0
                : (i + 1) / length;
    
            const numFull = Math.floor(fullRatio * barLength);
            const numEmpty = barLength - numFull;
    
            const secondsElapsed = Math.floor((Date.now() - startTime.getTime()) / 1000);

            const itemsPerSecond = (i + 1) / secondsElapsed;
            const estSecRemaining = length === 0
                ? 0
                : (length - (i + 1)) / itemsPerSecond;

            // Format various pieces
            const progress = `${i + 1}/${length}`;
            const percent = `${(fullRatio * 100).toFixed(0)}%`;
            const progressBar = `[${"=".repeat(numFull)}${" ".repeat(numEmpty)}]`;
            const elapsed = this.secondsToHoursMinutesSeconds(secondsElapsed);
            const remaining = this.secondsToHoursMinutesSeconds(estSecRemaining);
            
            return `\`\`\`${progressBar} ${progress} ${percent}\nElapsed   : ${elapsed}\nRemaining : ${remaining}\`\`\``;
        } catch (e) {
            this.ls.error(e, `Couldn't display progress bar (${i}/${length}, ${barLength})`)
            return "";
        }
    }

    secondsToHoursMinutesSeconds(seconds: number): string {
        const h = Math.floor(seconds / 3600);
        seconds %= 3600;
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        
        const hStr = h 
            ? `${h.toFixed(0)}h `
            : "";
        const mStr = h || m 
            ? `${m.toFixed(0)}m `
            : "";
        const sStr = `${s.toFixed(0)}s`;

        return hStr + mStr + sStr;
    }

}