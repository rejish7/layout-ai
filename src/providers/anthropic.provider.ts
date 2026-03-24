import { BaseProvider } from './base.provider';
import { ProviderConfig, ProviderCredentials, AIModel, MessageRequest, MessageResponse } from '../types/provider';

export class AnthropicProvider extends BaseProvider {
  private apiKey: string = '';

  constructor() {
    super({
      id: 'anthropic',
      name: 'Anthropic Claude',
      type: 'claude',
      authType: 'api_key',
      baseUrl: 'https://api.anthropic.com/v1',
      description: 'Claude 3, Claude 2 and other Anthropic models',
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
    return [
      {
        id: 'claude-3-opus-20240229',
        name: 'Claude 3 Opus',
        providerId: this.config.id,
        contextWindow: 200000,
        costPer1kInputTokens: 0.015,
        costPer1kOutputTokens: 0.075,
        isAvailable: true,
      },
      {
        id: 'claude-3-sonnet-20240229',
        name: 'Claude 3 Sonnet',
        providerId: this.config.id,
        contextWindow: 200000,
        costPer1kInputTokens: 0.003,
        costPer1kOutputTokens: 0.015,
        isAvailable: true,
      },
      {
        id: 'claude-3-haiku-20240307',
        name: 'Claude 3 Haiku',
        providerId: this.config.id,
        contextWindow: 200000,
        costPer1kInputTokens: 0.00025,
        costPer1kOutputTokens: 0.00125,
        isAvailable: true,
      },
    ];
  }

  async sendMessage(request: MessageRequest): Promise<MessageResponse> {
    const systemMessage = request.messages.find(m => m.role === 'system');
    const otherMessages = request.messages.filter(m => m.role !== 'system');

    const response = await fetch(`${this.config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: request.model,
        max_tokens: request.maxTokens || 2000,
        messages: otherMessages,
        system: systemMessage?.content,
      }),
    });

    const data: any = await response.json();

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${data.error?.message}`);
    }

    const tokens = {
      inputTokens: data.usage.input_tokens,
      outputTokens: data.usage.output_tokens,
      totalTokens: data.usage.input_tokens + data.usage.output_tokens,
    };

    const cost = this.estimateCost(tokens);

    return {
      content: data.content[0].text,
      tokens,
      cost,
      model: request.model,
      timestamp: Date.now(),
    };
  }

  async validateCredentials(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'test' }],
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  estimateCost(tokens: any): number {
    // Default to Claude 3 Haiku pricing
    return this.calculateTokenCost(
      tokens.inputTokens,
      tokens.outputTokens,
      0.00025,
      0.00125
    );
  }
}
