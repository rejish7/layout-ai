"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseProvider = void 0;
class BaseProvider {
    constructor(config) {
        this.config = config;
    }
    async getStatus() {
        return {
            isConnected: await this.validateCredentials(),
            availableModels: await this.listModels(),
        };
    }
    async validateCredentials() {
        return !!this.credentials?.accessToken || !!this.credentials?.apiKey;
    }
    estimateCost(tokens) {
        // Override in subclasses
        return 0;
    }
    calculateTokenCost(inputTokens, outputTokens, inputCost, outputCost) {
        return (inputTokens / 1000) * inputCost + (outputTokens / 1000) * outputCost;
    }
}
exports.BaseProvider = BaseProvider;
