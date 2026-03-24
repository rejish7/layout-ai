import { BaseProvider } from './base.provider';
import { ProviderConfig, ProviderCredentials, AIModel, MessageRequest, MessageResponse } from '../types/provider';

export class OpenAIProvider extends BaseProvider {
  private apiKey: string = '';

  constructor() {
    super({
      id: 'openai',
      name: 'OpenAI',
      type: 'openai',
      authType: 'api_key',
      baseUrl: 'https://api.openai.com/v1',
      description: 'GPT-4, GPT-3.5 and other OpenAI models',
    });
  }

  async authenticate(credentials: { apiKey: string }): Promise<ProviderCredentials> {
    this.apiKey = credentials.apiKey;
    await this.validateCredentials();

    this.credentials = {
      providerId: this.config.id,
      apiKey: this.apiKey,
    };

    return this.credentials;
  }

  async listModels(): Promise<AIModel[]> {
    try {
      const response = await fetch(`${this.config.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });

      const data: any = await response.json();

      return data.data
        .filter((m: any) => m.id.includes('gpt') || m.id.includes('text'))
        .map((m: any) => ({
          id: m.id,
          name: m.id,
          providerId: this.config.id,
          contextWindow: 8000,
          costPer1kInputTokens: m.id.includes('4') ? 0.03 : 0.0015,
          costPer1kOutputTokens: m.id.includes('4') ? 0.06 : 0.002,
          isAvailable: true,
        }));
    } catch (error) {
      console.error('Failed to list OpenAI models:', error);
      return this.getDefaultModels();
    }
  }

  async sendMessage(request: MessageRequest): Promise<MessageResponse> {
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

    const data: any = await response.json();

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

  async validateCredentials(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  estimateCost(tokens: any): number {
    // Default to GPT-3.5 pricing
    return this.calculateTokenCost(
      tokens.inputTokens,
      tokens.outputTokens,
      0.0015,
      0.002
    );
  }

  private getDefaultModels(): AIModel[] {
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
