import "reflect-metadata";
import {initInversify} from "./services/inversify.config";
import {TextChannel} from "discord.js";

initInversify(true);