import {injectable} from "inversify";

export interface IDateTimeService {
    getPreviousMondayForDate(input: Date): Date;
}

@injectable()
export class DateTimeService implements IDateTimeService {
    getPreviousMondayForDate(input: Date): Date {
        // Taken from
        // https://stackoverflow.com/questions/35088088/javascript-for-getting-the-previous-monday
        const day = input.getDay();
        const prevMonday = new Date();
        console.log(input.getDay());
        if(input.getDay() == 0){
            prevMonday.setDate(input.getDate() - 7);
        } else if (input.getDay() == 1) {
            prevMonday.setDate(input.getDate() - 7);
        }
        else{
            prevMonday.setDate(input.getDate() - (day-1));
        }
        console.log(prevMonday);
        return prevMonday;
    }

}