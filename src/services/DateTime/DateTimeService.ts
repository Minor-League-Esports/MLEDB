import { injectable } from "inversify";
import { isMonday, nextMonday, add, endOfDay } from "date-fns";

export interface IDateTimeService {
    getPreviousMondayForDate(input: Date, alwaysPrevious?: boolean): Date;
}

@injectable()
export class DateTimeService implements IDateTimeService {
    getPreviousMondayForDate(input: Date, alwaysPrevious = true): Date {
        // Taken from
        // https://stackoverflow.com/questions/35088088/javascript-for-getting-the-previous-monday
        let output;
        if (!isMonday(input)) {
            output = add(nextMonday(input), { days: -7 });
        } else if (isMonday(input) && alwaysPrevious) {
            output = add(input, { days: -7 });
        } else {
            output = input;
        }
        return add(endOfDay(output), { days: -1, seconds: 1 });
    }
}
