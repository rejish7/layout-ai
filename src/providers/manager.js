"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerManager = exports.ProviderManager = void 0;
const openai_provider_1 = require("./openai.provider");
const anthropic_provider_1 = require("./anthropic.provider");
const gemini_provider_1 = require("./gemini.provider");
const ollama_provider_1 = require("./ollama.provider");
const copilot_provider_1 = require("./copilot.provider");
const generic_openai_provider_1 = require("./generic-openai.provider");
const init_1 = require("../database/init");
class ProviderManager {
    constructor() {
        this.providers = new Map();
        this.activeProvider = null;
        this.initializeDefaultProviders();
    }
    initializeDefaultProviders() {
        this.providers.set('openai', new openai_provider_1.OpenAIProvider());
        this.providers.set('anthropic', new anthropic_provider_1.AnthropicProvider());
        this.providers.set('gemini', new gemini_provider_1.GeminiProvider());
        this.providers.set('ollama', new ollama_provider_1.OllamaProvider());
        this.providers.set('copilot', new copilot_provider_1.GitHubCopilotProvider());
    }
    async registerProvider(provider) {
        this.providers.set(provider.config.id, provider);
        this.persistProvider(provider);
    }
    registerOpenAICompatible(id, name, baseUrl, description) {
        const provider = new generic_openai_provider_1.OpenAICompatibleProvider(id, name, baseUrl, description);
        this.providers.set(id, provider);
        this.persistProvider(provider);
        return provider;
    }
    getProvider(providerId) {
        return this.providers.get(providerId);
    }
    getAllProviders() {
        return Array.from(this.providers.values());
    }
    setActiveProvider(providerId) {
        const provider = this.getProvider(providerId);
        if (!provider) {
            throw new Error(`Provider ${providerId} not found`);
        }
        this.activeProvider = provider;
        return provider;
    }
    getActiveProvider() {
        return this.activeProvider;
    }
    async authenticateProvider(providerId, credentials) {
        const provider = this.getProvider(providerId);
        if (!provider) {
            throw new Error(`Provider ${providerId} not found`);
        }
        const creds = await provider.authenticate(credentials);
        this.persistCredentials(creds);
        return creds;
    }
    persistProvider(provider) {
        try {
            const stmt = init_1.db.prepare(`
        INSERT OR REPLACE INTO providers (id, name, type, auth_type, base_url, is_local, config)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
            stmt.run(provider.config.id, provider.config.name, provider.config.type, provider.config.authType, provider.config.baseUrl || null, provider.config.isLocal ? 1 : 0, JSON.stringify(provider.config));
        }
        catch (error) {
            console.error('Failed to persist provider:', error);
        }
    }
    persistCredentials(credentials) {
        try {
            const stmt = init_1.db.prepare(`
        INSERT OR REPLACE INTO credentials (id, provider_id, api_key, access_token, subscription_tier, metadata)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
            stmt.run(`${credentials.providerId}_${Date.now()}`, credentials.providerId, credentials.apiKey || null, credentials.accessToken || null, credentials.subscriptionTier || null, JSON.stringify(credentials.metadata || {}));
        }
        catch (error) {
            console.error('Failed to persist credentials:', error);
        }
    }
    async loadStoredProviders() {
        try {
            const stmt = init_1.db.prepare('SELECT * FROM providers');
            const providers = stmt.all();
            for (const p of providers) {
                const config = JSON.parse(p.config);
                if (config.type === 'generic') {
                    this.registerOpenAICompatible(config.id, config.name, config.baseUrl, config.description);
                }
            }
        }
        catch (error) {
            console.error('Failed to load stored providers:', error);
        }
    }
    async loadStoredCredentials(providerId) {
        try {
            const stmt = init_1.db.prepare(`
        SELECT * FROM credentials WHERE provider_id = ? ORDER BY created_at DESC LIMIT 1
      `);
            const cred = stmt.get(providerId);
            if (cred) {
                const provider = this.getProvider(providerId);
                if (provider) {
                    provider.credentials = {
                        providerId: cred.provider_id,
                        apiKey: cred.api_key,
                        accessToken: cred.access_token,
                        subscriptionTier: cred.subscription_tier,
                        metadata: JSON.parse(cred.metadata),
                    };
                }
            }
        }
        catch (error) {
            console.error('Failed to load stored credentials:', error);
        }
    }
}
exports.ProviderManager = ProviderManager;
exports.providerManager = new ProviderManager();
