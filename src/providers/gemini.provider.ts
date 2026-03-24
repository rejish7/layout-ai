import { BaseProvider } from './base.provider';
import { ProviderConfig, ProviderCredentials, AIModel, MessageRequest, MessageResponse } from '../types/provider';

export class GeminiProvider extends BaseProvider {
  private apiKey: string = '';

  constructor() {
    super({
      id: 'gemini',
      name: 'Google Gemini',
      type: 'gemini',
      authType: 'api_key',
      baseUrl: 'https://generativelanguage.googleapis.com/v1',
      description: 'Google Gemini Pro and Ultra models',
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

  async sendMessage(request: MessageRequest): Promise<MessageResponse> {
    const contents = request.messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const response = await fetch(
      `${this.config.baseUrl}/models/${request.model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: request.maxTokens || 2000,
          },
        }),
      }
    );

    const data: any = await response.json();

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

  async validateCredentials(): Promise<boolean> {
    try {
      const response = await fetch(
        `${this.config.baseUrl}/models/gemini-pro:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'test' }] }],
          }),
        }
      );
      return response.ok;
    } catch {
      return false;
    }
  }

  estimateCost(tokens: any): number {
    return this.calculateTokenCost(
      tokens.inputTokens,
      tokens.outputTokens,
      0.0005,
      0.0015
    );
  }
}
