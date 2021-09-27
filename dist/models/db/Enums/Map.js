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
exports.MapInput = exports.Map = void 0;
const type_graphql_1 = require("type-graphql");
var Map;
(function (Map) {
    Map["AQUADOME"] = "AQUADOME";
    Map["BECKWITH_PARK"] = "BECKWITH_PARK";
    Map["BECKWITH_PARK_MIDNIGHT"] = "BECKWITH_PARK_MIDNIGHT";
    Map["BECKWITH_PARK_STORMY"] = "BECKWITH_PARK_STORMY";
    Map["CHAMPIONS_FIELD"] = "CHAMPIONS_FIELD";
    Map["CHAMPIONS_FIELD_DAY"] = "CHAMPIONS_FIELD_DAY";
    Map["DFH_STADIUM"] = "DFH_STADIUM";
    Map["DFH_STADIUM_DAY"] = "DFH_STADIUM_DAY";
    Map["DFH_STADIUM_SNOWY"] = "DFH_STADIUM_SNOWY";
    Map["DFH_STADIUM_STORMY"] = "DFH_STADIUM_STORMY";
    Map["FARMSTEAD"] = "FARMSTEAD";
    Map["FARMSTEAD_NIGHT"] = "FARMSTEAD_NIGHT";
    Map["MANNFIELD"] = "MANNFIELD";
    Map["MANNFIELD_NIGHT"] = "MANNFIELD_NIGHT";
    Map["MANNFIELD_SNOWY"] = "MANNFIELD_SNOWY";
    Map["MANNFIELD_STORMY"] = "MANNFIELD_STORMY";
    Map["NEO_TOKYO"] = "NEO_TOKYO";
    Map["SALTY_SHORES"] = "SALTY_SHORES";
    Map["SALTY_SHORES_NIGHT"] = "SALTY_SHORES_NIGHT";
    Map["STARBASE_ARC"] = "STARBASE_ARC";
    Map["FORBIDDEN_TEMPLE"] = "FORBIDDEN_TEMPLE";
    Map["URBAN_CENTRAL"] = "URBAN_CENTRAL";
    Map["URBAN_CENTRAL_DAWN"] = "URBAN_CENTRAL_DAWN";
    Map["URBAN_CENTRAL_NIGHT"] = "URBAN_CENTRAL_NIGHT";
    Map["UTOPIA_COLISEUM"] = "UTOPIA_COLISEUM";
    Map["UTOPIA_COLISEUM_DUSK"] = "UTOPIA_COLISEUM_DUSK";
    Map["UTOPIA_COLISEUM_SNOWY"] = "UTOPIA_COLISEUM_SNOWY";
    Map["WASTELAND"] = "WASTELAND";
    Map["WASTELAND_NIGHT"] = "WASTELAND_NIGHT";
    Map["RIVALS_ARENA"] = "RIVALS_ARENA";
    Map["UNKNOWN"] = "UNKNOWN";
})(Map = exports.Map || (exports.Map = {}));
let MapInput = class MapInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Map),
    __metadata("design:type", String)
], MapInput.prototype, "map", void 0);
MapInput = __decorate([
    (0, type_graphql_1.InputType)()
], MapInput);
exports.MapInput = MapInput;
(0, type_graphql_1.registerEnumType)(Map, {
    name: "Map"
});
