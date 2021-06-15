import { Role } from "discord.js";
import { injectable, inject } from "inversify";
import { ScrimRoleIds } from "../../models/db/Enums/ScrimRoleIds";
import { ScrimInternal } from "../../models/internal/Scrim/Scrim";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { TYPES } from "../types";

export interface IScrimRoleService {
    getScrimRole(scrim: ScrimInternal): Promise<Role | undefined>;
}

@injectable()
export class ScrimRoleService implements IScrimRoleService {
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;

    async getScrimRole(scrim: ScrimInternal): Promise<Role | undefined> {
        const role = await (await this.dhs.getMainServer()).roles.fetch(ScrimRoleIds[scrim.league]);
        return role ?? undefined;
    }
}
