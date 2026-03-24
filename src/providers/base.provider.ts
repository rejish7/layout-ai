import { IProvider, ProviderConfig, ProviderCredentials, AIModel, MessageRequest, MessageResponse, ProviderStatus, SubscriptionTier } from '../types/provider';

export abstract class BaseProvider implements IProvider {
  config: ProviderConfig;
  credentials?: ProviderCredentials;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  abstract authenticate(credentials: any): Promise<ProviderCredentials>;
  abstract listModels(): Promise<AIModel[]>;
  abstract sendMessage(request: MessageRequest): Promise<MessageResponse>;

  async getStatus(): Promise<ProviderStatus> {
    return {
      isConnected: await this.validateCredentials(),
      availableModels: await this.listModels(),
    };
  }

  async validateCredentials(): Promise<boolean> {
    return !!this.credentials?.accessToken || !!this.credentials?.apiKey;
  }

  estimateCost(tokens: any): number {
    // Override in subclasses
    return 0;
  }

  protected calculateTokenCost(inputTokens: number, outputTokens: number, inputCost: number, outputCost: number): number {
    return (inputTokens / 1000) * inputCost + (outputTokens / 1000) * outputCost;
  }
}
