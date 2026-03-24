"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAIProvider = void 0;
const base_provider_1 = require("./base.provider");
class OpenAIProvider extends base_provider_1.BaseProvider {
    constructor() {
        super({
            id: 'openai',
            name: 'OpenAI',
            type: 'openai',
            authType: 'api_key',
            baseUrl: 'https://api.openai.com/v1',
            description: 'GPT-4, GPT-3.5 and other OpenAI models',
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
            return data.data
                .filter((m) => m.id.includes('gpt') || m.id.includes('text'))
                .map((m) => ({
                id: m.id,
                name: m.id,
                providerId: this.config.id,
                contextWindow: 8000,
                costPer1kInputTokens: m.id.includes('4') ? 0.03 : 0.0015,
                costPer1kOutputTokens: m.id.includes('4') ? 0.06 : 0.002,
                isAvailable: true,
            }));
        }
        catch (error) {
            console.error('Failed to list OpenAI models:', error);
            return this.getDefaultModels();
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
            throw new Error(`OpenAI API error: ${data.error?.message}`);
        }
        const tokens = {
            inputTokens: data.usage.prompt_tokens,
            outputTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
        };
        const cost = this.estimateCost(tokens);
        return {
            content: data.choices[0].message.content,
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
        // Default to GPT-3.5 pricing
        return this.calculateTokenCost(tokens.inputTokens, tokens.outputTokens, 0.0015, 0.002);
    }
    getDefaultModels() {
        return [
            {
                id: 'gpt-4',
                name: 'GPT-4',
                providerId: this.config.id,
                contextWindow: 8192,
                costPer1kInputTokens: 0.03,
                costPer1kOutputTokens: 0.06,
                isAvailable: true,
            },
            {
                id: 'gpt-3.5-turbo',
                name: 'GPT-3.5 Turbo',
                providerId: this.config.id,
                contextWindow: 4096,
                costPer1kInputTokens: 0.0015,
                costPer1kOutputTokens: 0.002,
                isAvailable: true,
            },
        ];
    }
}
exports.OpenAIProvider = OpenAIProvider;
