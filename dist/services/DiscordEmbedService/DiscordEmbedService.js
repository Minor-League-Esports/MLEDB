"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiscordEmbedService = void 0;
const discord_js_1 = require("discord.js");
const inversify_1 = require("inversify");
const League_1 = require("../../models/db/Enums/League");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const types_1 = require("../types");
let DiscordEmbedService = class DiscordEmbedService {
    constructor() {
        this.limits = embedLimits;
        this.getGenericEmbed = async (title, desc, league = League_1.League.UNKNOWN) => {
            var _a, _b;
            const embed = new discord_js_1.MessageEmbed()
                .setThumbnail(await this.bS.getLeagueBadge(league))
                .setColor(await this.bS.getColorByLeague(league))
                .setFooter(await this.bS.getRandomFooter())
                .setTimestamp();
            // Empty strings are bad, so replace empty strings with zero width spaces, just in case.
            if (title) {
                embed.setTitle((_a = title.substring(0, this.limits.title)) !== null && _a !== void 0 ? _a : Unicode_1.Unicode.ZERO_WIDTH_SPACE);
            }
            if (desc) {
                embed.setDescription((_b = desc.substring(0, this.limits.desc)) !== null && _b !== void 0 ? _b : Unicode_1.Unicode.ZERO_WIDTH_SPACE);
            }
            return embed;
        };
        this.getEmbed = async (opts = {}) => {
            var _a, _b, _c, _d;
            const embed = new discord_js_1.MessageEmbed();
            const embedOpts = new EmbedOpts(opts);
            let charCount = 0;
            if (embedOpts.title) {
                embed.setTitle(embedOpts.title);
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
                    embed.setThumbnail((_a = embedOpts.thumbnail) !== null && _a !== void 0 ? _a : await this.bS.getLeagueBadge((_b = embedOpts.league) !== null && _b !== void 0 ? _b : League_1.League.UNKNOWN));
                }
                if (embedOpts.includeColor) {
                    embed.setColor((_c = embedOpts.color) !== null && _c !== void 0 ? _c : await this.bS.getColorByLeague((_d = embedOpts.league) !== null && _d !== void 0 ? _d : League_1.League.UNKNOWN));
                }
                if (embedOpts.includeTimestamp) {
                    embed.setTimestamp();
                }
                if (embedOpts.includeFooter) {
                    const footer = (await this.bS.getRandomFooter()).substring(0, this.limits.footer);
                    if ((charCount + footer.length) <= this.limits.totalCharCount) {
                        embed.setFooter(footer, embedOpts.includeLogo
                            ? await this.bS.getMLELogoLink()
                            : undefined);
                    }
                }
            }
            return embed;
        };
        this.getTeamEmbed = async (team_name, opts) => {
            const branding = await this.bS.getTeamBranding(team_name);
            if (branding) {
                return await this.getEmbed({
                    ...opts,
                    color: branding.primaryColor,
                    thumbnail: branding.logoImgLink,
                });
            }
            else {
                return await this.getEmbed({
                    ...opts,
                    color: await this.bS.getMLEColors(),
                    thumbnail: await this.bS.getMLELogoLink(),
                });
            }
        };
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], DiscordEmbedService.prototype, "bS", void 0);
DiscordEmbedService = __decorate([
    (0, inversify_1.injectable)()
], DiscordEmbedService);
exports.DiscordEmbedService = DiscordEmbedService;
const embedLimits = {
    title: 256,
    desc: 2048,
    fieldName: 256,
    fieldText: 1024,
    footer: 2048,
    totalCharCount: 6000,
    totalFields: 25
};
class EmbedOpts {
    constructor(opts) {
        var _a, _b;
        this.league = League_1.League.UNKNOWN;
        this.includeBranding = true;
        this.includeThumbnail = true;
        this.includeColor = true;
        this.includeTimestamp = true;
        this.includeFooter = true;
        this.includeLogo = false;
        this.fields = [];
        Object.assign(this, opts);
        this.title = (_a = this.title) === null || _a === void 0 ? void 0 : _a.substring(0, embedLimits.title);
        this.desc = (_b = this.desc) === null || _b === void 0 ? void 0 : _b.substring(0, embedLimits.desc);
        this.fields = this.fields.map(e => new FieldOpts(e))
            .sort((a, b) => { var _a, _b; return ((_a = b.priority) !== null && _a !== void 0 ? _a : 0) - ((_b = a.priority) !== null && _b !== void 0 ? _b : 0); });
    }
}
class FieldOpts {
    constructor(opts) {
        var _a, _b, _c, _d;
        this.inline = false;
        this.priority = 0;
        Object.assign(this, opts);
        this.name = (_b = (_a = this.name) === null || _a === void 0 ? void 0 : _a.substring(0, embedLimits.fieldName)) !== null && _b !== void 0 ? _b : Unicode_1.Unicode.ZERO_WIDTH_SPACE;
        this.text = (_d = (_c = this.text) === null || _c === void 0 ? void 0 : _c.substring(0, embedLimits.fieldText)) !== null && _d !== void 0 ? _d : Unicode_1.Unicode.ZERO_WIDTH_SPACE;
    }
}
