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
exports.EventFormatInput = exports.EventFormat = void 0;
const type_graphql_1 = require("type-graphql");
var EventFormat;
(function (EventFormat) {
    EventFormat["FRIENDLY"] = "FRIENDLY";
    EventFormat["COMPETITIVE"] = "COMPETITIVE";
    EventFormat["TOURNAMENT"] = "TOURNAMENT";
})(EventFormat = exports.EventFormat || (exports.EventFormat = {}));
let EventFormatInput = class EventFormatInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => EventFormat),
    __metadata("design:type", String)
], EventFormatInput.prototype, "eventformat", void 0);
EventFormatInput = __decorate([
    (0, type_graphql_1.InputType)()
], EventFormatInput);
exports.EventFormatInput = EventFormatInput;
(0, type_graphql_1.registerEnumType)(EventFormat, {
    name: "EventFormat"
});
