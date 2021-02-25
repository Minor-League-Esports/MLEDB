import {MessageEmbed} from "discord.js";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Unicode} from "../../models/db/Enums/Unicode";
import {IBrandingService} from "../Branding/BrandingService";
import {TYPES} from "../types";

export interface IDiscordEmbedService {

    /**
     * Get a generic, MLE-branded Discord embed.
     */
    getGenericEmbed(title?: string, desc?: string, league?: League): Promise<MessageEmbed>;

    /**
     * Opts are sanitized to ensure that you will receive a sendable embed back, even if its overloaded.
     */
    getEmbed(opts?: EmbedOpts): Promise<MessageEmbed>;

}

@injectable()
export class DiscordEmbedService implements IDiscordEmbedService {
    @inject(TYPES.BrandingService) bS: IBrandingService;

    limits = embedLimits;

    getGenericEmbed = async (title?: string, desc?: string, league: League = League.UNKNOWN): Promise<MessageEmbed> => { 
        const embed = new MessageEmbed()
            .setThumbnail(await this.bS.getLeagueBadge(league))
            .setColor(await this.bS.getColorByLeague(league))
            .setFooter(await this.bS.getRandomFooter(), await this.bS.getMLELogoLink())
            .setTimestamp();

        // Empty strings are bad, so replace empty strings with zero width spaces, just in case.
        if (title) {
            embed.setTitle(title.substring(0, this.limits.title) ?? Unicode.ZERO_WIDTH_SPACE);
        }
        if (desc) {
            embed.setDescription(desc.substring(0, this.limits.desc) ?? Unicode.ZERO_WIDTH_SPACE);
        }

        return embed;
    }
    
    getEmbed = async (opts: EmbedOpts = {}): Promise<MessageEmbed> => {
        const embed = new MessageEmbed();

        const embedOpts = new _EmbedOpts(opts);
        let charCount = 0;

        if (embedOpts.title) {
            embed.setDescription(embedOpts.title);
            charCount += embedOpts.title.length;
        }

        if (embedOpts.desc) {
            embed.setDescription(embedOpts.desc);
            charCount += embedOpts.desc.length;
        }

        for (const fieldOpts of embedOpts.fields) {
            if (fieldOpts.name.length + fieldOpts.text.length + charCount <= this.limits.totalCharCount) {
                embed.addField(fieldOpts.name, fieldOpts.text, fieldOpts.inline);
                charCount += fieldOpts.name.length + fieldOpts.text.length;
            }
        }

        /**
         * Branding is done last so that, if for some reason the randomly generated footer would push a field
         * out of being legally added, the field takes priority and the footer is skipped.
         */
        if (embedOpts.includeBranding) {
            if (embedOpts.includeThumbnail) {
                embed.setThumbnail(await this.bS.getLeagueBadge(embedOpts.league ?? League.UNKNOWN));
            }
            if (embedOpts.includeColor) {
                embed.setColor(await this.bS.getColorByLeague(embedOpts.league ?? League.UNKNOWN));
            }
            if (embedOpts.includeTimestamp) {
                embed.setTimestamp();
            }
            if (embedOpts.includeFooter) {
                const footer = (await this.bS.getRandomFooter()).substring(0, this.limits.footer);
                if ((charCount + footer.length) <= this.limits.totalCharCount) {
                    embed.setFooter(
                        footer,
                        embedOpts.includeLogo
                            ? await this.bS.getMLELogoLink()
                            : undefined
                    );
                    charCount += footer.length;
                }
            }
        }

        return embed;
    }
}

const embedLimits = {
    title: 256,
    desc: 2048,
    fieldName: 256,
    fieldText: 1024,
    footer: 2048,
    totalCharCount: 6000,
    totalFields: 25
};

export interface EmbedOpts { 
    title?: string;
    desc?: string;

    league?: League;
    includeBranding?: boolean;
    includeThumbnail?: boolean;
    includeColor?: boolean;
    includeTimestamp?: boolean;
    includeFooter?: boolean;
    includeLogo?: boolean;

    fields?: Array<FieldOpts>;
}

class _EmbedOpts {
    constructor(opts: EmbedOpts) {
        Object.assign(this, opts);
        this.title = this.title?.substring(0, embedLimits.title);
        this.desc = this.desc?.substring(0, embedLimits.desc);
        this.fields = this.fields.map(e => new _FieldOpts(e))
            .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    }

    title?: string;
    desc?: string;

    league: League = League.UNKNOWN;
    includeBranding = true;
    includeThumbnail = true;
    includeColor = true;
    includeTimestamp = true;
    includeFooter = true;
    includeLogo = true;

    fields: Array<_FieldOpts> = [];
}

export interface FieldOpts { 
    name?: string;
    text?: string;
    inline?: boolean;
    priority?: number;
}

class _FieldOpts { 
    constructor(opts: FieldOpts) { 
        Object.assign(this, opts);
        this.name = this.name?.substring(0, embedLimits.fieldName) ?? Unicode.ZERO_WIDTH_SPACE;
        this.text = this.text?.substring(0, embedLimits.fieldText) ?? Unicode.ZERO_WIDTH_SPACE;
    }

    name: string;
    text: string;
    inline = false;
    priority = 0;
}
