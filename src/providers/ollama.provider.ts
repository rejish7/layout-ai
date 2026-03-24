import { BaseProvider } from './base.provider';
import { ProviderConfig, ProviderCredentials, AIModel, MessageRequest, MessageResponse } from '../types/provider';

export class OllamaProvider extends BaseProvider {
  private baseUrl: string = 'http://localhost:11434';

  constructor(customBaseUrl?: string) {
    super({
      id: 'ollama',
      name: 'Ollama',
      type: 'ollama',
      authType: 'api_key',
      baseUrl: customBaseUrl || 'http://localhost:11434',
      description: 'Local LLMs via Ollama',
      isLocal: true,
    });
    if (customBaseUrl) {
      this.baseUrl = customBaseUrl;
    }
  }

  async authenticate(): Promise<ProviderCredentials> {
    // Ollama doesn't require authentication
    this.credentials = {
      providerId: this.config.id,
    };
    return this.credentials;
  }

  async listModels(): Promise<AIModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      const data: any = await response.json();

      return (data.models || []).map((m: any) => ({
        id: m.name,
        name: m.name,
        providerId: this.config.id,
        contextWindow: 4096,
        costPer1kInputTokens: 0, // Local = free
        costPer1kOutputTokens: 0,
        isAvailable: true,
      }));
    } catch (error) {
      console.error('Failed to list Ollama models:', error);
      return [];
    }
  }

  async sendMessage(request: MessageRequest): Promise<MessageResponse> {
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
    const data: any = JSON.parse(lastLine);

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

  async validateCredentials(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }
}
