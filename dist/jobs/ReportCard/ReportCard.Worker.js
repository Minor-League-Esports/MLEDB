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
exports.ReportCardWorker = void 0;
const helpers_1 = require("../helpers");
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const ChannelType_1 = require("../../models/db/Enums/ChannelType");
const discord_js_1 = require("discord.js");
const League_1 = require("../../models/db/Enums/League");
class ReportCardWorker extends helpers_1.BaseWorker {
    constructor() {
        super(...arguments);
        this.handler = async (job) => {
            if (!job.data.seriesId) {
                throw new Error("Missing Series ID in Report Card Worker");
            }
            const seriesReportCard = await this.reportCardsService.getReportCard(job.data.seriesId);
            const series = await this.seriesService.getSeriesById(job.data.seriesId);
            let cType;
            if (series.fixture) {
                const league = series.league;
                switch (league) {
                    case League_1.League.FOUNDATION:
                        cType = ChannelType_1.ChannelType.LEAGUE_REPORT_CARD_FOUNDATION;
                        break;
                    case League_1.League.ACADEMY:
                        cType = ChannelType_1.ChannelType.LEAGUE_REPORT_CARD_ACADEMY;
                        break;
                    case League_1.League.CHAMPION:
                        cType = ChannelType_1.ChannelType.LEAGUE_REPORT_CARD_CHAMPION;
                        break;
                    case League_1.League.MASTER:
                        cType = ChannelType_1.ChannelType.LEAGUE_REPORT_CARD_MASTER;
                        break;
                    case League_1.League.PREMIER:
                        cType = ChannelType_1.ChannelType.LEAGUE_REPORT_CARD_PREMIER;
                        break;
                    case League_1.League.UNKNOWN:
                        cType = ChannelType_1.ChannelType.REPORT_CARD_DEFAULT;
                        break;
                }
            }
            else {
                cType = ChannelType_1.ChannelType.REPORT_CARD_DEFAULT;
            }
            const channelId = await this.channelMapService.getChannelIdByType(cType); //check what league the series is in, change channel type based on that.
            const channel = await this.discordClient.channels.fetch(channelId);
            await channel.send(seriesReportCard);
        };
    }
    jobType() {
        return helpers_1.Jobs.REPORT_CARD;
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReportCardsService),
    __metadata("design:type", Object)
], ReportCardWorker.prototype, "reportCardsService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], ReportCardWorker.prototype, "channelMapService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_js_1.Client)
], ReportCardWorker.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], ReportCardWorker.prototype, "seriesService", void 0);
const _ReportCardWorker = new ReportCardWorker();
exports.ReportCardWorker = _ReportCardWorker;
