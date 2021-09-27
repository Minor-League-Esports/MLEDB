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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileStorageService = void 0;
const inversify_1 = require("inversify");
const client_s3_1 = require("@aws-sdk/client-s3");
const axios_1 = __importDefault(require("axios"));
let FileStorageService = class FileStorageService {
    constructor() {
        var _a, _b;
        this.region = "nyc3";
        this.s3 = new client_s3_1.S3({
            region: "nyc3",
            endpoint: {
                protocol: "https",
                hostname: "nyc3.digitaloceanspaces.com",
                path: ""
            },
            credentials: {
                secretAccessKey: (_a = process.env.file_token_secret) !== null && _a !== void 0 ? _a : "",
                accessKeyId: (_b = process.env.file_token) !== null && _b !== void 0 ? _b : ""
            }
        });
    }
    async uploadFile(input, filename, size) {
        try {
            await this.s3.send(new client_s3_1.PutObjectCommand({
                Body: input, Bucket: process.env.file_bucket, Key: filename, ContentLength: size
            }));
            return true;
        }
        catch (e) {
            console.error(e);
            return false;
        }
    }
    async listAllFiles() {
        var _a, _b;
        const files = await this.s3.send(new client_s3_1.ListObjectsCommand({ Bucket: process.env.file_bucket }));
        return (_b = (_a = files.Contents) === null || _a === void 0 ? void 0 : _a.map(f => f.Key).join("\n")) !== null && _b !== void 0 ? _b : "";
    }
    async listAllBuckets() {
        var _a, _b;
        const buckets = await this.s3.send(new client_s3_1.ListBucketsCommand({}));
        return (_b = (_a = buckets.Buckets) === null || _a === void 0 ? void 0 : _a.map(b => b.Name).join("\n")) !== null && _b !== void 0 ? _b : "";
    }
    async downloadFile(url) {
        const response = await (0, axios_1.default)({
            url,
            responseType: "stream",
            method: "get"
        });
        if (response.status < 400) {
            if (response.data === null) {
                throw new Error(`No attachment found on url: ${url}`);
            }
            return response.data;
        }
        else {
            throw new Error(`Unexpected response ${response.status}`);
        }
    }
};
FileStorageService = __decorate([
    (0, inversify_1.injectable)(),
    __metadata("design:paramtypes", [])
], FileStorageService);
exports.FileStorageService = FileStorageService;
