import { IProvider, ProviderType } from '../types/provider';
import { OpenAIProvider } from './openai.provider';
import { AnthropicProvider } from './anthropic.provider';
import { GeminiProvider } from './gemini.provider';
import { OllamaProvider } from './ollama.provider';
import { GitHubCopilotProvider } from './copilot.provider';
import { OpenAICompatibleProvider } from './generic-openai.provider';
import { db } from '../database/init';

export class ProviderManager {
  private providers: Map<string, IProvider> = new Map();
  private activeProvider: IProvider | null = null;

  constructor() {
    this.initializeDefaultProviders();
  }

  private initializeDefaultProviders() {
    this.providers.set('openai', new OpenAIProvider());
    this.providers.set('anthropic', new AnthropicProvider());
    this.providers.set('gemini', new GeminiProvider());
    this.providers.set('ollama', new OllamaProvider());
    this.providers.set('copilot', new GitHubCopilotProvider());
  }

  async registerProvider(provider: IProvider) {
    this.providers.set(provider.config.id, provider);
    this.persistProvider(provider);
  }

  registerOpenAICompatible(id: string, name: string, baseUrl: string, description: string) {
    const provider = new OpenAICompatibleProvider(id, name, baseUrl, description);
    this.providers.set(id, provider);
    this.persistProvider(provider);
    return provider;
  }

  getProvider(providerId: string): IProvider | undefined {
    return this.providers.get(providerId);
  }

  getAllProviders(): IProvider[] {
    return Array.from(this.providers.values());
  }

  setActiveProvider(providerId: string) {
    const provider = this.getProvider(providerId);
    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }
    this.activeProvider = provider;
    return provider;
  }

  getActiveProvider(): IProvider | null {
    return this.activeProvider;
  }

  async authenticateProvider(providerId: string, credentials: any) {
    const provider = this.getProvider(providerId);
    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }

    const creds = await provider.authenticate(credentials);
    this.persistCredentials(creds);
    return creds;
  }

  private persistProvider(provider: IProvider) {
    try {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO providers (id, name, type, auth_type, base_url, is_local, config)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        provider.config.id,
        provider.config.name,
        provider.config.type,
        provider.config.authType,
        provider.config.baseUrl || null,
        provider.config.isLocal ? 1 : 0,
        JSON.stringify(provider.config)
      );
    } catch (error) {
      console.error('Failed to persist provider:', error);
    }
  }

  private persistCredentials(credentials: any) {
    try {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO credentials (id, provider_id, api_key, access_token, subscription_tier, metadata)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        `${credentials.providerId}_${Date.now()}`,
        credentials.providerId,
        credentials.apiKey || null,
        credentials.accessToken || null,
        credentials.subscriptionTier || null,
        JSON.stringify(credentials.metadata || {})
      );
    } catch (error) {
      console.error('Failed to persist credentials:', error);
    }
  }

  async loadStoredProviders() {
    try {
      const stmt = db.prepare('SELECT * FROM providers');
      const providers = stmt.all() as any[];

      for (const p of providers) {
        const config = JSON.parse(p.config);
        if (config.type === 'generic') {
          this.registerOpenAICompatible(
            config.id,
            config.name,
            config.baseUrl,
            config.description
          );
        }
      }
    } catch (error) {
      console.error('Failed to load stored providers:', error);
    }
  }

  async loadStoredCredentials(providerId: string) {
    try {
      const stmt = db.prepare(`
        SELECT * FROM credentials WHERE provider_id = ? ORDER BY created_at DESC LIMIT 1
      `);
      const cred = stmt.get(providerId) as any;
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
    } catch (error) {
      console.error('Failed to load stored credentials:', error);
    }
  }
}

export const providerManager = new ProviderManager();
