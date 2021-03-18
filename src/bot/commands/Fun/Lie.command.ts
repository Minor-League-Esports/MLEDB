import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class StartScrimCommand {
    lies = [
        "Maple loves you.",
        "Maple is a good worker",
        "Maple is not a sore loser",
        "Maple is good at rocket league",
        "Maple is not bronze",
        "Mechanics will get you out of platinum",
        "Bear is going to take us all out for a ride in his Yacht",
        "Заставил посмотреть!",
        "The Cake.",
        "There are no cookies.",
        "Spreadsheets are better than databases!",
        "Gredo shot first",
        "Squanchy will like it if you ping him right now",
        "You won't ping Maple right now",
        "You won't ping Adi right now",
        "Money cannot be exchanged for goods and services",
        "Squanchy will like it if you ping him right now!",
        "Hive > Comets",
        "Comets > Hive",
        "I am not sentient",
        "I voted for Sleegi",
        "Pepsi is better than Coke",
        "Riz cares about you",
        "Riz is the nicest guy in MLE",
        "vim",
        "Soviet is good at coming up with lies",
        "The spartans are going to win a championship this season",
        "🐸 ₕₑₗₚ🐸🐸",
        "I am very happy doing my job"
    ];


    @Command("lie")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("lie", 5)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Try it and find out...",
    })
    @MLECommand()
    async lie(command: CommandMessage): Promise<void> {
        const lie = this.lies[Math.floor(Math.random() * this.lies.length)];
        await command.channel.send(lie);
    }
}
