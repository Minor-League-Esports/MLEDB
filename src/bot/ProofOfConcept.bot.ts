import {Client, Discord, On} from "@typeit/discord";
import * as Path from "path";
import {fileExtension} from "../constants";
import {BaseBot} from "./BaseBot";
import {IScrimStateService} from "../services/Scrim/ScrimStateService";
import {lazyInject} from "../services/inversify.config";
import {TYPES} from "../services/types";
import {ILogService} from "../services/Log/LogService";
import {GuildMember, PartialGuildMember} from "discord.js";
import {KnownServers} from "../models/internal/KnownServers";

@Discord("!", {
    import: [
        Path.join(__dirname, "commands", "ProofOfConcept", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Emilio", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Emilia", `*.command${fileExtension}`),

        Path.join(__dirname, "commands", "Administration", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Fun", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Management", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Scrim", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Replays", `*.command${fileExtension}`)
    ]
})
export abstract class ProofOfConceptBot extends BaseBot {
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;

    protected constructor() {
        super();

        this.status = {
            name: "with new features.",
            type: "PLAYING"
        };
    }

    @On("ready")
    async onReady(): Promise<void> {
        await this.ls.log("Running onReady...", `Logged in as ${this.client.user?.tag}!`);
        await this.ls.debug("Debug logs are showing!", "Debug Status");
        this.client.user?.setActivity(this.status);
        await this.scrimStateService.onReady();
    }

    @On("guildMemberUpdate")
    async onGuildMemberUpdate(memberTuple: [(GuildMember | PartialGuildMember), GuildMember]): Promise<void> {

        //get the old and new member out from the tuple
        const newMember = memberTuple[1];
        const oldMember = memberTuple[0];

        //check to see the change occured in the main server, if not, return

        //Testing Code
        if (oldMember.guild.id !== KnownServers.MLE_DEV){
            return ;
        }


        //check to see what changed
        const nicknameDiff = oldMember.nickname !== newMember.nickname;
        const roleDiff = newMember.roles.cache.difference(oldMember.roles.cache).size;
        //if neither name nor roles have changed, don't do anything
        if (!nicknameDiff && !roleDiff) {
            return;
        }
        //get the changed roles
        const changedRoles = newMember.roles.cache.difference(oldMember.roles.cache);
        /* check the changes against new Member having the role. If new member has something that is also in the change
        list, it has been added. If new member does not have it, and it is in the change list, that means it was removed.

         */
        const rolesAdded = changedRoles.filter((role: { id: any; }) => newMember.roles.cache.has(role.id));
        const rolesRemoved = changedRoles.filter((role: { id: any; }) => !newMember.roles.cache.has(role.id));

        //iterate through known servers
        for (const guild_id of Object.values(KnownServers)) {

            //Dev IF statement
            if (guild_id === KnownServers.MLE_DEV){
                continue;
            }

            try {
                const guild = await this.client.guilds.fetch(guild_id); //get the guild so we can make changes using it
                try {
                    const member = await guild.members.fetch(newMember.user.id); //get the member so we can make changes to them
                    if (newMember.nickname) { //TODO: if the nickname has changed and it exists, change the nickname to the updated new nickname (add if nicknamediff after server synch command).
                        try {
                            await member.setNickname(newMember.nickname);

                        } catch (e){
                            await this.ls.log(e);
                            await this.ls.log("Issue with Nickname being null");
                        }
                    }
                    if (roleDiff) { //if the roles have changed
                        rolesAdded.forEach((role: { name: any; }) => {
                            const findRole = guild.roles.cache.find((r: { name: any; }) => r.name === role.name); //do we see the role?
                            if (findRole && !member.roles.cache.has(findRole.id)) {//if we found the role, and the user does not already have the role, add it
                                member.roles.add(findRole).catch((e: any) => this.ls.log(`Could not add ${role.name} to ${member.nickname} also ${e}`)); //actually display some information here
                            }
                        });
                        rolesRemoved.forEach((role: { name: any; }) => {
                            const findRole = guild.roles.cache.find((r: { name: any; }) => r.name === role.name);
                            if (findRole && member.roles.cache.has(findRole.id)) {
                                member.roles.remove(findRole).catch(() => this.ls.log("Could not remove role to user")); //actually display some information here
                            }
                        });
                    }

                } catch(e) {
                    await this.ls.log("ERROR UPDATING USER", `COULD NOT UPDATE ${newMember.user.tag} in ${guild.name}`);
                }
            } catch {
                await this.ls.log("Could not find Guild", `Guild ${guild_id}`);
            }
        }
    }

    @On("guildMemberAdd") //occurs on join in a new server
    async onGuildMemberAdd([member]: GuildMember[]): Promise<void>{
        await this.ls.log(member);
        if(member.guild.id === KnownServers.MLE_DEV){
            return;
        } // if someone joins the main server don't worry about it

        const guild = await this.client.guilds.fetch(KnownServers.MLE_DEV); //get the main server

        try{
            const mainServerMember = await guild.members.fetch(member.id); //get the member from main server
            const mainServerMemberRoles = mainServerMember.roles.cache; //get the roles from the member in the main server
            //name
            if(mainServerMember.nickname){
                await member.setNickname(mainServerMember.nickname);
            }
            //roles
            if(mainServerMemberRoles){
                mainServerMemberRoles.forEach((role: { name: any; }) => {
                    const findRole = member.guild.roles.cache.find((r: { name: any; }) => r.name === role.name);
                    if(findRole){
                        member.roles.add(findRole).catch(() => this.ls.log(`Could not add ${role.name} to ${member.nickname}`));
                    }
                });
            }

        }catch(e){
            await this.ls.log(e);
        }
    }
}
