/**
 * Core Provider Interface - All AI providers implement this
 */

export type ProviderType = 'openai' | 'claude' | 'gemini' | 'copilot' | 'ollama' | 'generic';
export type SubscriptionTier = 'free' | 'pro' | 'business' | 'enterprise' | 'student' | 'organization';
export type AuthType = 'api_key' | 'oauth' | 'session';

export interface ProviderConfig {
  id: string;
  name: string;
  type: ProviderType;
  authType: AuthType;
  baseUrl?: string;
  description: string;
  icon?: string;
  isLocal?: boolean;
}

export interface ProviderCredentials {
  providerId: string;
  apiKey?: string;
  accessToken?: string;
  refreshToken?: string;
  subscriptionTier?: SubscriptionTier;
  expiresAt?: number;
  metadata?: Record<string, any>;
}

export interface AIModel {
  id: string;
  name: string;
  providerId: string;
  contextWindow: number;
  costPer1kInputTokens: number;
  costPer1kOutputTokens: number;
  isAvailable: boolean;
  tier?: SubscriptionTier[];
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface MessageResponse {
  content: string;
  tokens: TokenUsage;
  cost: number;
  model: string;
  timestamp: number;
}

export interface MessageRequest {
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export interface ProviderStatus {
  isConnected: boolean;
  subscriptionTier?: SubscriptionTier;
  availableModels: AIModel[];
  rateLimitRemaining?: number;
  rateLimitReset?: number;
}

export interface IProvider {
  config: ProviderConfig;
  credentials?: ProviderCredentials;

  // Authentication
  authenticate(credentials: any): Promise<ProviderCredentials>;
  refreshCredentials?(): Promise<ProviderCredentials>;
  revokeCredentials?(): Promise<void>;

  // Model management
  listModels(): Promise<AIModel[]>;
  getStatus(): Promise<ProviderStatus>;

  // Core functionality
  sendMessage(request: MessageRequest): Promise<MessageResponse>;

  // Utility
  estimateCost(tokens: TokenUsage): number;
  validateCredentials(): Promise<boolean>;
}
