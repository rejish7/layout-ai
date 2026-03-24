"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GitHubCopilotProvider = void 0;
const base_provider_1 = require("./base.provider");
class GitHubCopilotProvider extends base_provider_1.BaseProvider {
    constructor() {
        super({
            id: 'copilot',
            name: 'GitHub Copilot',
            type: 'copilot',
            authType: 'oauth',
            baseUrl: 'https://api.github.com',
            description: 'GitHub Copilot for Students, Organizations, and Pro users',
        });
        this.accessToken = '';
    }
    async authenticate(credentials) {
        this.accessToken = credentials.accessToken;
        // Validate and get subscription info
        const subscriptionTier = await this.detectSubscriptionTier();
        this.credentials = {
            providerId: this.config.id,
            accessToken: this.accessToken,
            subscriptionTier,
        };
        return this.credentials;
    }
    async detectSubscriptionTier() {
        try {
            // Check Copilot entitlements via GitHub API
            const response = await fetch('https://api.github.com/user/copilot_sku', {
                headers: {
                    Authorization: `Bearer ${this.accessToken}`,
                    'X-GitHub-Api-Version': '2022-11-28',
                },
            });
            if (!response.ok) {
                return 'free';
            }
            const data = await response.json();
            if (data.seat?.github_copilot_business) {
                return 'enterprise';
            }
            if (data.seat?.github_copilot_pro) {
                return 'pro';
            }
            if (data.seat?.github_copilot_for_business) {
                return 'business';
            }
            // Check if user is student (via education endpoint)
            const studentCheck = await fetch('https://api.github.com/user', {
                headers: { Authorization: `Bearer ${this.accessToken}` },
            });
            const user = await studentCheck.json();
            if (user.email && user.email.includes('@edu')) {
                return 'student';
            }
            return 'free';
        }
        catch (error) {
            console.error('Failed to detect subscription tier:', error);
            return 'free';
        }
    }
    async listModels() {
        // Copilot uses different models based on subscription
        const tier = this.credentials?.subscriptionTier || 'free';
        const baseModels = [
            {
                id: 'gpt-4-turbo',
                name: 'GPT-4 Turbo (via Copilot)',
                providerId: this.config.id,
                contextWindow: 128000,
                costPer1kInputTokens: 0, // Included
                costPer1kOutputTokens: 0,
                isAvailable: true,
                tier: ['pro', 'business', 'enterprise'],
            },
            {
                id: 'gpt-35-turbo',
                name: 'GPT-3.5 Turbo (via Copilot)',
                providerId: this.config.id,
                contextWindow: 4096,
                costPer1kInputTokens: 0,
                costPer1kOutputTokens: 0,
                isAvailable: true,
                tier: ['student', 'pro', 'business', 'enterprise'],
            },
        ];
        // Filter based on subscription
        return baseModels.filter(m => !m.tier || m.tier.includes(tier));
    }
    async sendMessage(request) {
        // Copilot doesn't have a direct REST API for chat
        // In a real implementation, you'd use VS Code Extension Host API
        // or the undocumented Copilot API
        // For MVP, we'll use a placeholder or proxy through a wrapper service
        throw new Error('GitHub Copilot Chat API is not directly available via REST. ' +
            'In production, integrate with VS Code Extension Host or use a Copilot wrapper service.');
    }
    async validateCredentials() {
        try {
            const response = await fetch('https://api.github.com/user', {
                headers: { Authorization: `Bearer ${this.accessToken}` },
            });
            return response.ok;
        }
        catch {
            return false;
        }
    }
    estimateCost(tokens) {
        // Copilot is included in subscription, no per-token cost
        return 0;
    }
}
exports.GitHubCopilotProvider = GitHubCopilotProvider;
