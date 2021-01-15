import {PlayerSubscriber} from "./Player/Player.eventSubscriber";
import {EventSubscriber} from "@mikro-orm/core";
import {Player} from "./Player/Player.type";

export const Subscribers: [EventSubscriber] = [
    PlayerSubscriber as EventSubscriber<Player>
];