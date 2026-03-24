"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaProvider = void 0;
const base_provider_1 = require("./base.provider");
class OllamaProvider extends base_provider_1.BaseProvider {
    constructor(customBaseUrl) {
        super({
            id: 'ollama',
            name: 'Ollama',
            type: 'ollama',
            authType: 'api_key',
            baseUrl: customBaseUrl || 'http://localhost:11434',
            description: 'Local LLMs via Ollama',
            isLocal: true,
        });
        this.baseUrl = 'http://localhost:11434';
        if (customBaseUrl) {
            this.baseUrl = customBaseUrl;
        }
    }
    async authenticate() {
        // Ollama doesn't require authentication
        this.credentials = {
            providerId: this.config.id,
        };
        return this.credentials;
    }
    async listModels() {
        try {
            const response = await fetch(`${this.baseUrl}/api/tags`);
            const data = await response.json();
            return (data.models || []).map((m) => ({
                id: m.name,
                name: m.name,
                providerId: this.config.id,
                contextWindow: 4096,
                costPer1kInputTokens: 0, // Local = free
                costPer1kOutputTokens: 0,
                isAvailable: true,
            }));
        }
        catch (error) {
            console.error('Failed to list Ollama models:', error);
            return [];
        }
    }
    async sendMessage(request) {
        const response = await fetch(`${this.baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: request.model,
                messages: request.messages.filter(m => m.role !== 'system'),
            }),
        });
        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.statusText}`);
        }
        // Ollama streams by default, but we'll read the full response
        const text = await response.text();
        const lines = text.trim().split('\n');
        const lastLine = lines[lines.length - 1];
        const data = JSON.parse(lastLine);
        const tokens = {
            inputTokens: data.prompt_eval_count || 0,
            outputTokens: data.eval_count || 0,
            totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
        };
        return {
            content: data.message?.content || '',
            tokens,
            cost: 0, // Local = free
            model: request.model,
            timestamp: Date.now(),
        };
    }
    async validateCredentials() {
        try {
            const response = await fetch(`${this.baseUrl}/api/tags`);
            return response.ok;
        }
        catch {
            return false;
        }
    }
}
exports.OllamaProvider = OllamaProvider;
