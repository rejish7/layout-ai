"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiProvider = void 0;
const base_provider_1 = require("./base.provider");
class GeminiProvider extends base_provider_1.BaseProvider {
    constructor() {
        super({
            id: 'gemini',
            name: 'Google Gemini',
            type: 'gemini',
            authType: 'api_key',
            baseUrl: 'https://generativelanguage.googleapis.com/v1',
            description: 'Google Gemini Pro and Ultra models',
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
        return [
            {
                id: 'gemini-pro',
                name: 'Gemini Pro',
                providerId: this.config.id,
                contextWindow: 32768,
                costPer1kInputTokens: 0.0005,
                costPer1kOutputTokens: 0.0015,
                isAvailable: true,
            },
            {
                id: 'gemini-pro-vision',
                name: 'Gemini Pro Vision',
                providerId: this.config.id,
                contextWindow: 12000,
                costPer1kInputTokens: 0.0,
                costPer1kOutputTokens: 0.0,
                isAvailable: true,
            },
        ];
    }
    async sendMessage(request) {
        const contents = request.messages
            .filter(m => m.role !== 'system')
            .map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
        }));
        const response = await fetch(`${this.config.baseUrl}/models/${request.model}:generateContent?key=${this.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents,
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: request.maxTokens || 2000,
                },
            }),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(`Gemini API error: ${data.error?.message}`);
        }
        const tokens = {
            inputTokens: data.usageMetadata?.promptTokenCount || 0,
            outputTokens: data.usageMetadata?.candidatesTokenCount || 0,
            totalTokens: (data.usageMetadata?.promptTokenCount || 0) + (data.usageMetadata?.candidatesTokenCount || 0),
        };
        const cost = this.estimateCost(tokens);
        return {
            content: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
            tokens,
            cost,
            model: request.model,
            timestamp: Date.now(),
        };
    }
    async validateCredentials() {
        try {
            const response = await fetch(`${this.config.baseUrl}/models/gemini-pro:generateContent?key=${this.apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ role: 'user', parts: [{ text: 'test' }] }],
                }),
            });
            return response.ok;
        }
        catch {
            return false;
        }
    }
    estimateCost(tokens) {
        return this.calculateTokenCost(tokens.inputTokens, tokens.outputTokens, 0.0005, 0.0015);
    }
}
exports.GeminiProvider = GeminiProvider;
