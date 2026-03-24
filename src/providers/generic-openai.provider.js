"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAICompatibleProvider = void 0;
const base_provider_1 = require("./base.provider");
class OpenAICompatibleProvider extends base_provider_1.BaseProvider {
    constructor(id, name, baseUrl, description) {
        super({
            id,
            name,
            type: 'generic',
            authType: 'api_key',
            baseUrl,
            description,
        });
        this.apiKey = '';
    }
    async authenticate(credentials) {
        this.apiKey = credentials.apiKey;
        await this.validateCredentials();
        this.credentials = {
            providerId: this.config.id,
            apiKey: this.apiKey,
        };
        return this.credentials;
    }
    async listModels() {
        try {
            const response = await fetch(`${this.config.baseUrl}/models`, {
                headers: { Authorization: `Bearer ${this.apiKey}` },
            });
            const data = await response.json();
            return (data.data || data.models || [])
                .map((m) => ({
                id: m.id || m.name,
                name: m.id || m.name,
                providerId: this.config.id,
                contextWindow: m.context_window || 4096,
                costPer1kInputTokens: 0.001, // Default estimate
                costPer1kOutputTokens: 0.002,
                isAvailable: true,
            }));
        }
        catch (error) {
            console.error(`Failed to list ${this.config.name} models:`, error);
            return [];
        }
    }
    async sendMessage(request) {
        const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: request.model,
                messages: request.messages,
                temperature: request.temperature || 0.7,
                max_tokens: request.maxTokens || 2000,
            }),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(`${this.config.name} API error: ${data.error?.message}`);
        }
        const tokens = {
            inputTokens: data.usage?.prompt_tokens || 0,
            outputTokens: data.usage?.completion_tokens || 0,
            totalTokens: data.usage?.total_tokens || 0,
        };
        const cost = this.estimateCost(tokens);
        return {
            content: data.choices?.[0]?.message?.content || '',
            tokens,
            cost,
            model: request.model,
            timestamp: Date.now(),
        };
    }
    async validateCredentials() {
        try {
            const response = await fetch(`${this.config.baseUrl}/models`, {
                headers: { Authorization: `Bearer ${this.apiKey}` },
            });
            return response.ok;
        }
        catch {
            return false;
        }
    }
    estimateCost(tokens) {
        return this.calculateTokenCost(tokens.inputTokens, tokens.outputTokens, 0.001, 0.002);
    }
}
exports.OpenAICompatibleProvider = OpenAICompatibleProvider;
